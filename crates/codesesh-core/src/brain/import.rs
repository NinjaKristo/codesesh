//! Reads the official "export my data" zip files from Claude and ChatGPT.
use super::{Conversation, Entry, Source};
use anyhow::{Context, Result, bail};
use serde::de::{DeserializeSeed, Deserializer, Error, SeqAccess, Visitor};
use serde_json::Value;
use std::{collections::HashSet, fs::File, io::BufReader, path::Path};

fn is_conversation_file(name: &str) -> bool {
    let base = name.rsplit('/').next().unwrap_or(name);
    base.starts_with("conversations") && base.ends_with(".json")
}

/// Whether a zip holds website chats, judged by its file list only.
pub fn is_export(path: &Path) -> bool {
    File::open(path)
        .ok()
        .and_then(|file| zip::ZipArchive::new(BufReader::new(file)).ok())
        .is_some_and(|zip| {
            zip.file_names()
                .flatten()
                .any(|name| is_conversation_file(&name))
        })
}

/// Streams every conversation in the export, so a large archive never sits in memory whole.
pub fn read_export(path: &Path, visit: &mut dyn FnMut(Conversation) -> Result<()>) -> Result<()> {
    let file = File::open(path).context("The export file could not be opened")?;
    let mut zip =
        zip::ZipArchive::new(BufReader::new(file)).context("This file is not a readable zip")?;
    let mut names: Vec<String> = zip
        .file_names()
        .flatten()
        .filter(|name| is_conversation_file(name))
        .map(|name| name.into_owned())
        .collect();
    names.sort();
    if names.is_empty() {
        bail!("This zip has no conversations file, so it is not a Claude or ChatGPT export");
    }
    for name in names {
        let entry = BufReader::new(zip.by_name(&name)?);
        let mut json = serde_json::Deserializer::from_reader(entry);
        Each(&mut |value| match parse(&value) {
            Some(conversation) => visit(conversation),
            None => Ok(()),
        })
        .deserialize(&mut json)
        .with_context(|| format!("{name} could not be read"))?;
    }
    Ok(())
}

struct Each<'a>(&'a mut dyn FnMut(Value) -> Result<()>);

impl<'de> DeserializeSeed<'de> for Each<'_> {
    type Value = ();
    fn deserialize<D: Deserializer<'de>>(self, deserializer: D) -> Result<(), D::Error> {
        deserializer.deserialize_seq(self)
    }
}

impl<'de> Visitor<'de> for Each<'_> {
    type Value = ();
    fn expecting(&self, formatter: &mut std::fmt::Formatter) -> std::fmt::Result {
        formatter.write_str("a list of conversations")
    }
    fn visit_seq<A: SeqAccess<'de>>(self, mut items: A) -> Result<(), A::Error> {
        while let Some(value) = items.next_element::<Value>()? {
            (self.0)(value).map_err(|error| A::Error::custom(format!("{error:#}")))?;
        }
        Ok(())
    }
}

pub(super) fn parse(value: &Value) -> Option<Conversation> {
    if value["mapping"].is_object() {
        chatgpt(value)
    } else if value["chat_messages"].is_array() {
        claude(value)
    } else {
        None
    }
}

fn title(value: &Value) -> String {
    match value.as_str().map(str::trim) {
        Some(title) if !title.is_empty() => title.to_owned(),
        _ => "Untitled chat".into(),
    }
}

fn chatgpt(value: &Value) -> Option<Conversation> {
    let id = value["conversation_id"]
        .as_str()
        .or_else(|| value["id"].as_str())?;
    let seconds = |value: &Value| value.as_f64().map(|seconds| (seconds * 1000.0) as i64);
    let mapping = value["mapping"].as_object()?;
    // The website shows one branch: the one that ends at `current_node`.
    let mut nodes = Vec::new();
    let mut seen = HashSet::new();
    let mut cursor = value["current_node"].as_str();
    while let Some(node) = cursor
        .filter(|id| seen.insert(*id))
        .and_then(|id| mapping.get(id))
    {
        nodes.push(node);
        cursor = node["parent"].as_str();
    }
    nodes.reverse();
    if nodes.is_empty() {
        nodes = mapping.values().collect();
        nodes.sort_by_key(|node| seconds(&node["message"]["create_time"]).unwrap_or(0));
    }
    let created_at = seconds(&value["create_time"]).unwrap_or(0);
    let messages = nodes
        .into_iter()
        .filter_map(|node| {
            let message = &node["message"];
            let role = message["author"]["role"].as_str()?;
            if role == "system"
                || message["metadata"]["is_visually_hidden_from_conversation"] == Value::Bool(true)
            {
                return None;
            }
            let content = &message["content"];
            if matches!(
                content["content_type"].as_str(),
                Some(
                    "user_editable_context"
                        | "model_editable_context"
                        | "thoughts"
                        | "reasoning_recap"
                )
            ) {
                return None;
            }
            let mut text = Vec::new();
            for part in content["parts"].as_array().into_iter().flatten() {
                match part {
                    Value::String(part) => text.push(part.as_str()),
                    part if part["text"].is_string() => text.extend(part["text"].as_str()),
                    part if part["asset_pointer"].is_string() => text.push("[attachment]"),
                    _ => (),
                }
            }
            text.extend(content["text"].as_str());
            Entry::new(
                role,
                seconds(&message["create_time"]).unwrap_or(created_at),
                &text.join("\n"),
            )
        })
        .collect();
    Some(Conversation {
        source: Source::Chatgpt,
        agent: String::new(),
        external_id: id.to_owned(),
        title: title(&value["title"]),
        created_at,
        updated_at: seconds(&value["update_time"]).unwrap_or(created_at),
        messages,
    })
}

fn claude(value: &Value) -> Option<Conversation> {
    let time = |value: &Value| {
        chrono::DateTime::parse_from_rfc3339(value.as_str()?)
            .ok()
            .map(|time| time.timestamp_millis())
    };
    let created_at = time(&value["created_at"]).unwrap_or(0);
    let messages = value["chat_messages"]
        .as_array()?
        .iter()
        .filter_map(|message| {
            let role = match message["sender"].as_str()? {
                "human" => "user",
                sender => sender,
            };
            let mut text = Vec::new();
            for part in message["content"].as_array().into_iter().flatten() {
                match part["type"].as_str() {
                    Some("text") => text.extend(part["text"].as_str().map(str::to_owned)),
                    // Artifacts and files Claude wrote live in the tool input.
                    Some("tool_use") => {
                        let mut input = format!("[tool {}]", part["name"].as_str().unwrap_or(""));
                        for value in part["input"]
                            .as_object()
                            .into_iter()
                            .flat_map(|o| o.values())
                        {
                            if let Some(value) = value.as_str() {
                                input.push('\n');
                                input.push_str(value);
                            }
                        }
                        text.push(input);
                    }
                    _ => (),
                }
            }
            if text.iter().all(|text| text.trim().is_empty()) {
                text.extend(message["text"].as_str().map(str::to_owned));
            }
            for file in message["attachments"].as_array().into_iter().flatten() {
                text.push(format!(
                    "[file {}]\n{}",
                    file["file_name"].as_str().unwrap_or(""),
                    file["extracted_content"].as_str().unwrap_or("")
                ));
            }
            Entry::new(
                role,
                time(&message["created_at"]).unwrap_or(created_at),
                &text.join("\n"),
            )
        })
        .collect();
    Some(Conversation {
        source: Source::Claude,
        agent: String::new(),
        external_id: value["uuid"].as_str()?.to_owned(),
        title: title(&value["name"]),
        created_at,
        updated_at: time(&value["updated_at"]).unwrap_or(created_at),
        messages,
    })
}
