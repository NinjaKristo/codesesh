//! Writes TOOLCALL.md: every question of a session and the tool code that followed it.
use anyhow::{Context, Result, bail};
use codesesh_core::{model::SessionHead, storage::SessionStep};
use regex::{Captures, Regex};
use serde::Serialize;
use serde_json::Value;
use std::{
    fmt::Write as _,
    fs,
    io::{BufRead, BufReader},
    path::{Path, PathBuf},
    sync::LazyLock,
};

/// Shown as a code block of their own, even when they fit on one line.
const CODE_FIELDS: [&str; 6] = ["command", "cmd", "commandline", "script", "code", "patch"];
/// Text that agents add to a person's message.
const ADDED_BLOCKS: [&str; 9] = [
    "system-reminder",
    "environment_context",
    "session_context",
    "user_instructions",
    "task-notification",
    "command-message",
    "local-command-caveat",
    "local-command-stdout",
    "turn_aborted",
];

#[derive(Debug, Serialize)]
pub struct Saved {
    path: String,
    questions: usize,
    calls: usize,
    hidden: usize,
}

pub fn save(head: &SessionHead, steps: &[SessionStep]) -> Result<Saved> {
    let folder = Path::new(&head.directory);
    if !folder.is_absolute() || !folder.is_dir() {
        bail!(
            "This session's folder no longer exists: {}",
            if head.directory.is_empty() {
                "(not recorded)"
            } else {
                &head.directory
            }
        );
    }
    let marker = format!(
        "<!-- CodeSesh tool calls: {}/{} -->",
        head.reference.agent_name, head.reference.session_id
    );
    let mut page = Page::default();
    page.render(head, &marker, steps);
    let path = target(folder, &marker, &head.reference.session_id)?;
    let draft = path.with_extension("md.tmp");
    fs::write(&draft, &page.text)
        .and_then(|()| fs::rename(&draft, &path))
        .inspect_err(|_| drop(fs::remove_file(&draft)))
        .with_context(|| format!("Couldn't write {}", path.display()))?;
    Ok(Saved {
        path: path.display().to_string(),
        questions: page.questions,
        calls: page.calls,
        hidden: page.hidden,
    })
}

/// TOOLCALL.md, unless that file belongs to another session or was not written here.
fn target(folder: &Path, marker: &str, session_id: &str) -> Result<PathBuf> {
    let id: Vec<char> = session_id
        .chars()
        .filter(char::is_ascii_alphanumeric)
        .collect();
    let short: String = id[id.len().saturating_sub(8)..].iter().collect();
    for name in ["TOOLCALL.md".to_owned(), format!("TOOLCALL-{short}.md")] {
        let path = folder.join(name);
        if !path.exists() {
            return Ok(path);
        }
        let mut first = String::new();
        let file = fs::File::open(&path)?;
        // A file that is not text is certainly not ours.
        if BufReader::new(file).read_line(&mut first).is_ok() && first.trim() == marker {
            return Ok(path);
        }
    }
    bail!(
        "{} already has TOOLCALL files that belong to something else",
        folder.display()
    )
}

#[derive(Default)]
struct Page {
    text: String,
    questions: usize,
    calls: usize,
    hidden: usize,
}

impl Page {
    fn render(&mut self, head: &SessionHead, marker: &str, steps: &[SessionStep]) {
        let mut body = Page::default();
        let mut previous: Option<String> = None;
        let mut calls_since = 0;
        for step in steps {
            match step {
                SessionStep::Question(text) => {
                    let Some(question) = question(text) else {
                        continue;
                    };
                    // Some agents record the same prompt twice.
                    if calls_since == 0 && previous.as_ref() == Some(&question) {
                        continue;
                    }
                    if body.questions > 0 && calls_since == 0 {
                        body.text.push_str("No tool calls.\n\n");
                    }
                    calls_since = 0;
                    body.questions += 1;
                    let shown = body.hide(&question);
                    let _ = writeln!(body.text, "## Question {}\n", body.questions);
                    for line in shown.lines() {
                        body.text.push_str(if line.is_empty() { ">" } else { "> " });
                        body.text.push_str(line);
                        body.text.push('\n');
                    }
                    body.text.push('\n');
                    previous = Some(question);
                }
                SessionStep::Call {
                    tool,
                    input,
                    failed,
                } => {
                    if body.questions == 0 && body.calls == 0 {
                        body.text.push_str("## Before the first question\n\n");
                    }
                    calls_since += 1;
                    body.calls += 1;
                    let failed = if *failed { " (failed)" } else { "" };
                    let _ = writeln!(body.text, "### Call {}: {tool}{failed}\n", body.calls);
                    body.input(tool, input.as_ref());
                }
            }
        }
        if body.questions > 0 && calls_since == 0 {
            body.text.push_str("No tool calls.\n\n");
        }
        let title = body.hide(head.display_title.as_deref().unwrap_or(&head.title));
        let title = title.split_whitespace().collect::<Vec<_>>().join(" ");
        self.text = format!(
            "{marker}\n# Tool calls: {title}\n\n- Agent: {}\n- Session: {}\n- Questions: {}\n- Tool calls: {}\n",
            head.reference.agent_name, head.reference.session_id, body.questions, body.calls
        );
        if body.hidden > 0 {
            let _ = writeln!(
                self.text,
                "- Hidden: {} values that look like passwords or keys",
                body.hidden
            );
        }
        self.text.push('\n');
        self.text.push_str(body.text.trim_end());
        self.text.push('\n');
        self.questions = body.questions;
        self.calls = body.calls;
        self.hidden = body.hidden;
    }

    fn input(&mut self, tool: &str, input: Option<&Value>) {
        match input {
            None | Some(Value::Null) => self.text.push_str("No input recorded.\n\n"),
            Some(Value::Object(fields)) if fields.is_empty() => {
                self.text.push_str("No input.\n\n");
            }
            Some(Value::Object(fields)) => {
                let is_code = |key: &str| CODE_FIELDS.contains(&key.to_lowercase().as_str());
                let mut blocks = Vec::new();
                let mut listed = false;
                for (key, value) in fields {
                    let text = match value {
                        Value::Null => continue,
                        Value::String(text) => text.clone(),
                        Value::Array(words)
                            if is_code(key) && words.iter().all(Value::is_string) =>
                        {
                            let words: Vec<_> = words.iter().filter_map(Value::as_str).collect();
                            words.join(" ")
                        }
                        Value::Array(_) | Value::Object(_) => {
                            let text = serde_json::to_string_pretty(value).unwrap_or_default();
                            blocks.push((key, text, "json".to_owned()));
                            continue;
                        }
                        other => other.to_string(),
                    };
                    if is_code(key) || text.contains(['\n', '`']) {
                        let language = language(tool, key, fields);
                        blocks.push((key, text, language));
                    } else {
                        let text = self.hide(&text);
                        let _ = writeln!(self.text, "- {key}: `{text}`");
                        listed = true;
                    }
                }
                if listed {
                    self.text.push('\n');
                }
                // The code itself comes first.
                blocks.sort_by_key(|(key, _, _)| !is_code(key));
                for (key, text, language) in blocks {
                    if !is_code(key) {
                        let _ = writeln!(self.text, "{key}:\n");
                    }
                    self.block(&text, &language);
                }
            }
            Some(Value::String(text)) => {
                let patch = text.trim_start().starts_with("*** Begin Patch");
                self.block(text, if patch { "diff" } else { "" });
            }
            Some(other) => {
                let text = serde_json::to_string_pretty(other).unwrap_or_default();
                self.block(&text, "json");
            }
        }
    }

    fn block(&mut self, text: &str, language: &str) {
        let text = self.hide(text);
        let (mut longest, mut run) = (0, 0);
        for character in text.chars() {
            run = if character == '`' { run + 1 } else { 0 };
            longest = longest.max(run);
        }
        let fence = "`".repeat(longest.max(2) + 1);
        let text = text.trim_end_matches(['\r', '\n']);
        let _ = writeln!(self.text, "{fence}{language}\n{text}\n{fence}\n");
    }

    /// The file sits in a project folder, where it can end up in a commit.
    fn hide(&mut self, text: &str) -> String {
        static ASSIGNED: LazyLock<Regex> = LazyLock::new(|| {
            Regex::new(
                r#"(?i)(\b[a-z0-9_-]*(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)["']?\s*[:=]\s*["']?)([a-z0-9_+/=!@#%^&*.~-]{8,})"#,
            )
            .expect("valid pattern")
        });
        let text = crate::brain::KEY_FORMATS.replace_all(text, |_: &Captures| {
            self.hidden += 1;
            "[hidden]"
        });
        ASSIGNED
            .replace_all(&text, |found: &Captures| {
                // Code such as `password = settings.password` is not a password.
                if found[2].bytes().any(|byte| byte.is_ascii_digit()) {
                    self.hidden += 1;
                    format!("{}[hidden]", &found[1])
                } else {
                    found[0].to_owned()
                }
            })
            .into_owned()
    }
}

fn language(tool: &str, key: &str, fields: &serde_json::Map<String, Value>) -> String {
    let tool = tool.to_lowercase();
    match key.to_lowercase().as_str() {
        "command" | "cmd" | "commandline" | "script" => {
            let windows = tool.contains("powershell") || tool.contains("pwsh");
            return if windows { "powershell" } else { "bash" }.into();
        }
        "patch" | "diff" => return "diff".into(),
        "code" => return String::new(),
        _ => (),
    }
    ["file_path", "path", "filePath", "target_file", "TargetFile"]
        .iter()
        .find_map(|name| fields.get(*name)?.as_str())
        .and_then(|path| Path::new(path).extension()?.to_str())
        .filter(|extension| extension.bytes().all(|byte| byte.is_ascii_alphanumeric()))
        .unwrap_or_default()
        .to_lowercase()
}

/// The person's own words, or None when an agent wrote the whole message.
fn question(text: &str) -> Option<String> {
    static ADDED: LazyLock<Vec<Regex>> = LazyLock::new(|| {
        ADDED_BLOCKS
            .iter()
            .map(|tag| Regex::new(&format!(r"(?s)<{tag}\b[^>]*>.*?</{tag}>")).expect("valid tag"))
            .collect()
    });
    static SKILL: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r#"(?s)<skill\b(?:[^>]*\bname="([^"]*)")?[^>]*>(?:\s*<name>([^<]*)</name>)?.*?(?:</skill>|\z)"#)
            .expect("valid pattern")
    });
    static COMMAND_TAGS: LazyLock<Regex> =
        LazyLock::new(|| Regex::new(r"</?command-(?:name|args)>").expect("valid pattern"));
    static TERMINAL_CODES: LazyLock<Regex> =
        LazyLock::new(|| Regex::new(r"\x1b\[[0-9;?]*[A-Za-z~]").expect("valid pattern"));
    let text = TERMINAL_CODES.replace_all(text, "");
    let text = text.trim();
    if text.starts_with("This session is being continued from a previous conversation") {
        return None;
    }
    if let Some(rest) = text.strip_prefix("Base directory for this skill:") {
        let folder = rest.lines().next().unwrap_or_default().trim();
        let name = folder.rsplit(['/', '\\']).next().unwrap_or_default();
        return Some(format!("[Skill: {name}]"));
    }
    let mut text = text.to_owned();
    for block in ADDED.iter() {
        text = block.replace_all(&text, "").into_owned();
    }
    let text = SKILL.replace_all(&text, |found: &Captures| {
        let name = found
            .get(1)
            .or(found.get(2))
            .map_or("", |name| name.as_str());
        format!("[Skill: {name}]")
    });
    let text = COMMAND_TAGS.replace_all(&text, " ");
    let text = text.trim();
    (!text.is_empty()).then(|| text.to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn head(folder: &Path, id: &str) -> SessionHead {
        serde_json::from_value(json!({
            "reference": {"agentName": "codex", "sessionId": id},
            "title": "Fix\nthe pump", "directory": folder, "time_created": 1.0, "time_updated": 2.0, "smart_tags": [],
            "project_identity": {"kind": "path", "key": "k", "displayName": "d"},
            "stats": {"message_count": 1, "total_input_tokens": 0, "total_output_tokens": 0, "total_cost": 0.0}
        }))
        .unwrap()
    }

    fn call(tool: &str, input: Value) -> SessionStep {
        SessionStep::Call {
            tool: tool.into(),
            input: Some(input),
            failed: false,
        }
    }

    fn ask(text: &str) -> SessionStep {
        SessionStep::Question(text.into())
    }

    #[test]
    fn questions_are_followed_by_the_complete_code() {
        let dir = tempfile::tempdir().unwrap();
        let long = "echo x\n".repeat(2000);
        let steps = [
            ask("Fix it\nplease <system-reminder>noise</system-reminder>"),
            ask("Fix it\nplease"),
            call("Bash", json!({"command": long, "description": "Run it"})),
            ask("This session is being continued from a previous conversation that ran out"),
            call(
                "Write",
                json!({"file_path": "a.md", "content": "```js\n1\n```"}),
            ),
            ask("<skill>\n<name>ghw</name>\nlots\n</skill>"),
            ask("\u{1b}[200~Thanks\u{1b}[201~"),
        ];
        let saved = save(&head(dir.path(), "session-1"), &steps).unwrap();
        assert_eq!((saved.questions, saved.calls, saved.hidden), (3, 2, 0));
        let text = fs::read_to_string(dir.path().join("TOOLCALL.md")).unwrap();
        assert!(text.contains("# Tool calls: Fix the pump\n"));
        assert!(text.contains("## Question 1\n\n> Fix it\n> please\n\n### Call 1: Bash\n"));
        assert!(text.contains(&format!("- description: `Run it`\n\n```bash\n{long}```\n")));
        assert!(text.contains("content:\n\n````md\n```js\n1\n```\n````\n"));
        assert!(text.contains("## Question 2\n\n> [Skill: ghw]\n\nNo tool calls.\n"));
        assert!(text.ends_with("## Question 3\n\n> Thanks\n\nNo tool calls.\n"));
        assert!(!text.contains("noise") && !text.contains("being continued"));
    }

    #[test]
    fn only_its_own_file_is_replaced() {
        let dir = tempfile::tempdir().unwrap();
        let first = head(dir.path(), "aaaa-00000001");
        let second = head(dir.path(), "aaaa-00000002");
        let steps = [ask("One"), call("Bash", json!({"command": "ls"}))];
        assert!(save(&first, &steps).unwrap().path.ends_with("TOOLCALL.md"));
        assert!(save(&first, &steps).unwrap().path.ends_with("TOOLCALL.md"));
        let other = save(&second, &steps).unwrap().path;
        assert!(other.ends_with("TOOLCALL-00000002.md"));
        fs::write(&other, "my notes").unwrap();
        assert!(save(&second, &steps).is_err());
        assert_eq!(fs::read_to_string(&other).unwrap(), "my notes");
        assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 2);
        let gone = save(&head(&dir.path().join("gone"), "x"), &steps).unwrap_err();
        assert!(gone.to_string().contains("no longer exists"));
    }

    #[test]
    fn keys_are_hidden_but_ordinary_code_is_not() {
        let mut page = Page::default();
        let text = page.hide("DB_PASSWORD=hunter2222 ghp_abcdefghijklmnopqrstuvwxyz0123");
        assert_eq!(text, "DB_PASSWORD=[hidden] [hidden]");
        assert_eq!(page.hidden, 2);
        let code = "password = settings.password; api_key: String, secret=$TOKEN";
        assert_eq!(page.hide(code), code);
    }
}
