//! Every tool call of a session in order, without its output.
use super::{body, brain_text::clip};
use crate::{
    model::{MessagePart, SessionReference, ToolPartStatus},
    wire::SessionToolCall,
};
use anyhow::Result;
use rusqlite::{Connection, params};
use serde_json::Value;

const TEXT_BYTES: usize = 400;

pub fn session_tool_calls(
    db: &Connection,
    reference: &SessionReference,
) -> Result<Vec<SessionToolCall>> {
    let mut statement = db.prepare_cached(
        "SELECT message_index,parts_json,parts_format_version FROM messages WHERE source_node_id=? AND agent_name=? AND session_id=? ORDER BY message_index",
    )?;
    let mut rows = statement.query(params![
        reference.source_node_id,
        reference.agent_name,
        reference.session_id
    ])?;
    let mut calls = Vec::new();
    while let Some(row) = rows.next()? {
        let message_index = row.get::<_, i64>(0)? as usize;
        let raw = body::unpack(row.get_ref(1)?)?;
        if !raw.contains("\"tool\"") {
            continue;
        }
        let parts = body::decode_parts(&raw, row.get(2)?)?;
        for (part_index, part) in parts.into_iter().enumerate() {
            let MessagePart::Tool {
                tool, title, state, ..
            } = part
            else {
                continue;
            };
            calls.push(SessionToolCall {
                message_index,
                part_index,
                tool,
                title,
                status: state.status,
                input: state.input.map(parsed).map(shorten),
                metadata: state.metadata.map(shorten),
            });
        }
    }
    Ok(calls)
}

/// What a person wrote, or a tool call with its complete input, in transcript order.
pub enum SessionStep {
    Question(String),
    Call {
        tool: String,
        input: Option<Value>,
        failed: bool,
    },
}

pub fn session_steps(db: &Connection, reference: &SessionReference) -> Result<Vec<SessionStep>> {
    let mut statement = db.prepare_cached(
        "SELECT role='user' AND automated=0 AND subagent_id IS NULL,parts_json,parts_format_version FROM messages WHERE source_node_id=? AND agent_name=? AND session_id=? ORDER BY message_index",
    )?;
    let mut rows = statement.query(params![
        reference.source_node_id,
        reference.agent_name,
        reference.session_id
    ])?;
    let mut steps = Vec::new();
    while let Some(row) = rows.next()? {
        let asked: bool = row.get(0)?;
        let raw = body::unpack(row.get_ref(1)?)?;
        let mut question = Vec::new();
        for part in body::decode_parts(&raw, row.get(2)?)? {
            match part {
                MessagePart::Text { text, .. } if asked => question.push(text),
                MessagePart::Tool { tool, state, .. } => steps.push(SessionStep::Call {
                    tool,
                    input: state.input.map(parsed),
                    failed: state.status == ToolPartStatus::Error,
                }),
                _ => (),
            }
        }
        if !question.is_empty() {
            steps.push(SessionStep::Question(question.join("\n")));
        }
    }
    Ok(steps)
}

/// Some agents store input as JSON text, which has to be read before it can be shortened.
fn parsed(value: Value) -> Value {
    match &value {
        Value::String(text) if text.trim_start().starts_with('{') => {
            serde_json::from_str(text).unwrap_or(value)
        }
        _ => value,
    }
}

fn shorten(value: Value) -> Value {
    match value {
        Value::String(text) if text.len() > TEXT_BYTES => {
            Value::String(clip(&text, TEXT_BYTES).to_owned())
        }
        Value::Array(values) => values.into_iter().take(20).map(shorten).collect(),
        Value::Object(values) => values
            .into_iter()
            .map(|(key, value)| (key, shorten(value)))
            .collect(),
        other => other,
    }
}
