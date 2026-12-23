//! Talks to the installed Claude Code and Codex programs, which are signed in to the user's
//! Claude Pro and ChatGPT Plus plans. No key is ever read or passed on: variables that could
//! switch either program to separately billed use are removed first, and the sign-in is checked.
use anyhow::{Context, Result, bail};
use codesesh_core::brain::Source;
use serde::Deserialize;
use serde_json::Value;
use std::{path::PathBuf, process::Stdio, time::Duration};
use tokio::{io::AsyncWriteExt, process::Command};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Client {
    Claude,
    Chatgpt,
}

const CLAUDE_ARGS: &[&str] = &[
    "-p",
    "--tools",
    "",
    "--setting-sources",
    "",
    "--strict-mcp-config",
    "--disable-slash-commands",
    "--no-session-persistence",
    "--output-format",
    "json",
    "--system-prompt",
    "Answer from the material in the message. You have no tools.",
];

const CODEX_ARGS: &[&str] = &[
    "exec",
    "--ephemeral",
    "--ignore-user-config",
    "--ignore-rules",
    "--skip-git-repo-check",
    "--no-read-memories",
    "--no-subagents",
    "--sandbox",
    "read-only",
    "--web-search",
    "disabled",
    "--color",
    "never",
    "--json",
    "-c",
    "forced_login_method=\"chatgpt\"",
    "-c",
    "model_provider=\"openai\"",
    "-c",
    "analytics.enabled=false",
    "-c",
    "approval_policy=\"never\"",
    "--disable",
    "shell_tool",
    "--disable",
    "unified_exec",
    "--disable",
    "apps",
    "--disable",
    "plugins",
    "--disable",
    "hooks",
    "--disable",
    "browser_use",
    "--disable",
    "in_app_browser",
    "--disable",
    "computer_use",
    "--disable",
    "image_generation",
    "--disable",
    "view_image",
    "-",
];

impl Client {
    pub fn source(self) -> Source {
        match self {
            Self::Claude => Source::AskClaude,
            Self::Chatgpt => Source::AskChatgpt,
        }
    }

    fn name(self) -> &'static str {
        match self {
            Self::Claude => "Claude Code",
            Self::Chatgpt => "Codex",
        }
    }

    /// The real program, not a shell wrapper, so stopping a question stops the program.
    fn program(self) -> Option<PathBuf> {
        let (name, nested) = match self {
            Self::Claude => ("claude", None),
            Self::Chatgpt => (
                "codex",
                Some(
                    "node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe",
                ),
            ),
        };
        let file = format!("{name}{}", std::env::consts::EXE_SUFFIX);
        std::env::split_paths(&std::env::var_os("PATH")?)
            .filter(|folder| folder.is_absolute())
            .flat_map(|folder| {
                [
                    Some(folder.join(&file)),
                    nested
                        .filter(|_| cfg!(windows))
                        .map(|path| folder.join(path)),
                ]
            })
            .flatten()
            .find(|path| path.is_file())
    }

    pub fn installed(self) -> bool {
        self.program().is_some()
    }

    fn command(self) -> Result<Command> {
        let program = self
            .program()
            .with_context(|| format!("{} is not installed on this computer", self.name()))?;
        let mut command = Command::new(program);
        for (key, _) in std::env::vars_os() {
            if billed_or_nested(&key.to_string_lossy()) {
                command.env_remove(key);
            }
        }
        command
            .env("CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", "1")
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);
        #[cfg(windows)]
        command.creation_flags(0x0800_0000); // No console window.
        Ok(command)
    }

    pub async fn check_subscription(self) -> Result<()> {
        let mut command = self.command()?;
        command.args(match self {
            Self::Claude => ["auth", "status"],
            Self::Chatgpt => ["login", "status"],
        });
        let output = tokio::time::timeout(Duration::from_secs(20), command.output())
            .await
            .with_context(|| format!("{} did not report its sign-in", self.name()))??;
        let text = format!(
            "{}{}",
            String::from_utf8_lossy(&output.stdout),
            String::from_utf8_lossy(&output.stderr)
        );
        if !self.on_subscription(&text) {
            bail!(
                "{} is not signed in with your {} plan. Sign in there, then ask again.",
                self.name(),
                match self {
                    Self::Claude => "Claude",
                    Self::Chatgpt => "ChatGPT",
                }
            );
        }
        Ok(())
    }

    pub(super) fn on_subscription(self, status: &str) -> bool {
        match self {
            Self::Claude => status
                .find('{')
                .and_then(|start| {
                    serde_json::Deserializer::from_str(&status[start..])
                        .into_iter::<Value>()
                        .next()?
                        .ok()
                })
                .is_some_and(|status| {
                    status["loggedIn"] == true
                        && status["authMethod"] == "claude.ai"
                        && status["apiProvider"] == "firstParty"
                }),
            Self::Chatgpt => status.contains("Logged in using ChatGPT"),
        }
    }

    pub async fn ask(self, prompt: &str) -> Result<String> {
        // An empty folder keeps project files and instructions out of the question.
        let folder = tempfile::tempdir()?;
        let mut command = self.command()?;
        command
            .args(match self {
                Self::Claude => CLAUDE_ARGS,
                Self::Chatgpt => CODEX_ARGS,
            })
            .current_dir(folder.path())
            .stdin(Stdio::piped());
        let mut child = command.spawn()?;
        let mut stdin = child.stdin.take().context("no input")?;
        let send = async move {
            let _ = stdin.write_all(prompt.as_bytes()).await;
            drop(stdin);
        };
        let (_, output) = tokio::time::timeout(Duration::from_secs(300), async {
            tokio::join!(send, child.wait_with_output())
        })
        .await
        .with_context(|| format!("{} took longer than 5 minutes", self.name()))?;
        self.answer(&String::from_utf8_lossy(&output?.stdout))
            .with_context(|| format!("{} could not answer", self.name()))
    }

    pub(super) fn answer(self, output: &str) -> Result<String> {
        let mut answer = None;
        let mut problem = None;
        for value in serde_json::Deserializer::from_str(output)
            .into_iter::<Value>()
            .map_while(Result::ok)
        {
            match self {
                Self::Claude => {
                    let text = value["result"].as_str().map(str::to_owned);
                    if value["is_error"] == true {
                        problem = text;
                    } else {
                        answer = text;
                    }
                }
                Self::Chatgpt => match value["type"].as_str() {
                    Some("item.completed") if value["item"]["type"] == "agent_message" => {
                        answer = value["item"]["text"].as_str().map(str::to_owned);
                    }
                    Some("turn.failed") => {
                        problem = value["error"]["message"].as_str().map(str::to_owned);
                    }
                    Some("error") => problem = value["message"].as_str().map(str::to_owned),
                    _ => (),
                },
            }
        }
        match (answer.filter(|text| !text.trim().is_empty()), problem) {
            (Some(answer), _) => Ok(answer),
            (None, Some(problem)) => bail!(problem),
            (None, None) => bail!("it returned no answer"),
        }
    }
}

/// Keys and address overrides would leave the subscription; the rest marks a nested session.
pub(super) fn billed_or_nested(key: &str) -> bool {
    let key = key.to_ascii_uppercase();
    let kept = [
        "CLAUDE_CONFIG_DIR",
        "CLAUDE_CODE_OAUTH_TOKEN",
        "CLAUDE_CODE_GIT_BASH_PATH",
        "CODEX_HOME",
    ];
    !kept.contains(&key.as_str())
        && ["ANTHROPIC", "OPENAI", "AZURE_OPENAI", "CLAUDE", "CODEX"]
            .iter()
            .any(|prefix| key.starts_with(prefix))
}
