//! Readable text of collected sessions, for the second-brain index.
use super::body;
use crate::model::MessagePart;
use anyhow::Result;
use rusqlite::{Connection, params};
use serde_json::Value;

/// Tool input and output are kept to their first part; the full record stays in the session.
const TOOL_TEXT_BYTES: usize = 1200;

pub struct SessionStamp {
    pub source_node_id: String,
    pub agent_name: String,
    pub session_id: String,
    pub title: String,
    pub created_at: i64,
    pub updated_at: i64,
    pub message_count: i64,
}

pub struct SessionText {
    pub role: String,
    pub created_at: i64,
    pub text: String,
}

/// Some agents record fractional milliseconds, which SQLite keeps as REAL; hence the casts.
pub fn session_stamps(db: &Connection) -> Result<Vec<SessionStamp>> {
    let mut statement = db.prepare(
        "SELECT source_node_id,agent_name,session_id,title,CAST(time_created AS INTEGER),CAST(MAX(activity_time,COALESCE(time_updated,0)) AS INTEGER),message_count FROM sessions ORDER BY activity_time DESC",
    )?;
    let rows = statement.query_map([], |row| {
        Ok(SessionStamp {
            source_node_id: row.get(0)?,
            agent_name: row.get(1)?,
            session_id: row.get(2)?,
            title: row.get(3)?,
            created_at: row.get(4)?,
            updated_at: row.get(5)?,
            message_count: row.get(6)?,
        })
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

pub fn session_text(db: &Connection, session: &SessionStamp) -> Result<Vec<SessionText>> {
    let mut statement = db.prepare_cached(
        "SELECT role,CAST(time_created AS INTEGER),parts_json,parts_format_version FROM messages WHERE source_node_id=? AND agent_name=? AND session_id=? ORDER BY message_index",
    )?;
    let rows = statement.query_map(
        params![
            session.source_node_id,
            session.agent_name,
            session.session_id
        ],
        |row| {
            let raw = body::unpack(row.get_ref(2)?)?;
            Ok(SessionText {
                role: row.get(0)?,
                created_at: row.get(1)?,
                text: readable(&body::decode_parts(&raw, row.get(3)?)?),
            })
        },
    )?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

fn readable(parts: &[MessagePart]) -> String {
    let mut out = Vec::new();
    for part in parts {
        match part {
            MessagePart::Text { text, .. }
            | MessagePart::Reasoning { text, .. }
            | MessagePart::Plan { text, .. } => out.push(text.trim().to_owned()),
            MessagePart::Tool {
                tool, state, title, ..
            } => {
                let mut line = format!("[tool {tool}] {}", title.as_deref().unwrap_or(""));
                for value in [&state.input, &state.output, &state.error]
                    .into_iter()
                    .flatten()
                {
                    let mut text = String::new();
                    strings(value, &mut text);
                    line.push('\n');
                    line.push_str(clip(text.trim(), TOOL_TEXT_BYTES));
                }
                out.push(line.trim().to_owned());
            }
            MessagePart::Image { .. } => (),
        }
    }
    out.retain(|text| !text.is_empty());
    out.join("\n")
}

fn strings(value: &Value, out: &mut String) {
    if out.len() > TOOL_TEXT_BYTES {
        return;
    }
    match value {
        Value::String(text) => {
            out.push_str(text);
            out.push('\n');
        }
        Value::Array(values) => values.iter().for_each(|value| strings(value, out)),
        Value::Object(values) => values.values().for_each(|value| strings(value, out)),
        _ => (),
    }
}

pub(crate) fn clip(text: &str, bytes: usize) -> &str {
    let mut end = bytes.min(text.len());
    while !text.is_char_boundary(end) {
        end -= 1;
    }
    &text[..end]
}
