//! The second brain: one local database of website chats and coding sessions, searchable by
//! meaning and by word. It is a copy that only grows; a chat or session that later disappears
//! from its source stays here.
mod import;
#[cfg(test)]
mod tests;

pub use import::{is_export, read_export};

use crate::storage::brain_text::clip;
use anyhow::{Context, Result};
use rusqlite::{Connection, OpenFlags, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use std::{
    cmp::Reverse,
    collections::{BinaryHeap, HashMap},
    path::Path,
    time::Duration,
};

const SCHEMA: &str = "
CREATE TABLE IF NOT EXISTS conversations(
  id INTEGER PRIMARY KEY, source TEXT NOT NULL, agent TEXT NOT NULL, external_id TEXT NOT NULL,
  title TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
  fingerprint TEXT NOT NULL, message_count INTEGER NOT NULL,
  UNIQUE(source, agent, external_id));
CREATE INDEX IF NOT EXISTS conversations_recent ON conversations(source, updated_at DESC);
CREATE TABLE IF NOT EXISTS messages(
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, role TEXT NOT NULL, created_at INTEGER NOT NULL, text TEXT NOT NULL,
  sources_json TEXT, PRIMARY KEY(conversation_id, position)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS chunks(
  id INTEGER PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, text TEXT NOT NULL, embedded INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS chunks_conversation ON chunks(conversation_id);
CREATE INDEX IF NOT EXISTS chunks_pending ON chunks(id) WHERE embedded=0;
CREATE TABLE IF NOT EXISTS vectors(
  chunk_id INTEGER PRIMARY KEY REFERENCES chunks(id) ON DELETE CASCADE,
  source TEXT NOT NULL, data BLOB NOT NULL);
CREATE VIRTUAL TABLE IF NOT EXISTS chunk_fts USING fts5(text, content='chunks', content_rowid='id');
CREATE TRIGGER IF NOT EXISTS chunk_added AFTER INSERT ON chunks BEGIN
  INSERT INTO chunk_fts(rowid,text) VALUES(new.id,new.text); END;
CREATE TRIGGER IF NOT EXISTS chunk_removed AFTER DELETE ON chunks BEGIN
  INSERT INTO chunk_fts(chunk_fts,rowid,text) VALUES('delete',old.id,old.text); END;
";

const CHUNK_BYTES: usize = 1400;
const CANDIDATES: usize = 80;
const HITS_PER_CONVERSATION: usize = 3;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Source {
    Claude,
    Chatgpt,
    Sessions,
    /// Questions asked in the app itself. Kept for rereading, never searched.
    AskClaude,
    AskChatgpt,
}

impl Source {
    pub const SEARCHABLE: [Self; 3] = [Self::Claude, Self::Chatgpt, Self::Sessions];
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Claude => "claude",
            Self::Chatgpt => "chatgpt",
            Self::Sessions => "sessions",
            Self::AskClaude => "ask-claude",
            Self::AskChatgpt => "ask-chatgpt",
        }
    }
}

pub struct Entry {
    pub role: String,
    pub created_at: i64,
    pub text: String,
}

impl Entry {
    pub fn new(role: &str, created_at: i64, text: &str) -> Option<Self> {
        let text = text.trim();
        (!text.is_empty()).then(|| Self {
            role: role.to_owned(),
            created_at,
            text: text.to_owned(),
        })
    }
}

pub struct Conversation {
    pub source: Source,
    pub agent: String,
    pub external_id: String,
    pub title: String,
    pub created_at: i64,
    pub updated_at: i64,
    pub messages: Vec<Entry>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationHead {
    pub id: i64,
    pub source: String,
    pub title: String,
    pub created_at: i64,
    pub updated_at: i64,
    pub message_count: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredMessage {
    pub role: String,
    pub created_at: i64,
    pub text: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sources: Option<serde_json::Value>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Hit {
    pub chunk_id: i64,
    pub conversation_id: i64,
    pub source: String,
    pub agent: String,
    pub external_id: String,
    pub title: String,
    pub updated_at: i64,
    pub position: i64,
    pub text: String,
}

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Totals {
    pub claude: i64,
    pub chatgpt: i64,
    pub sessions: i64,
    pub sessions_by_agent: Vec<AgentSessions>,
    pub chunks: i64,
    pub vectors: i64,
}

/// Coding sessions of one agent, under the name people know it by.
#[derive(Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentSessions {
    pub agent: String,
    pub sessions: i64,
}

/// One question asked in the app, with its answer and the excerpts that were sent.
pub struct Exchange<'a> {
    pub external_id: &'a str,
    pub at: i64,
    pub question: &'a str,
    pub answer: &'a str,
    pub sources: &'a serde_json::Value,
}

pub struct PendingChunk {
    pub id: i64,
    pub text: String,
}

pub struct BrainStore {
    db: Connection,
}

impl BrainStore {
    pub fn open(path: &Path) -> Result<Self> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let db = Connection::open(path).context("The second brain database is unavailable")?;
        db.busy_timeout(Duration::from_secs(10))?;
        db.execute_batch(
            "PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;",
        )?;
        db.execute_batch(SCHEMA)?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o600))?;
        }
        Ok(Self { db })
    }

    pub fn open_read_only(path: &Path) -> Result<Self> {
        let db = Connection::open_with_flags(
            path,
            OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
        )
        .context("The second brain database is unavailable")?;
        db.busy_timeout(Duration::from_secs(10))?;
        Ok(Self { db })
    }

    pub fn fingerprint(
        &self,
        source: Source,
        agent: &str,
        external_id: &str,
    ) -> Result<Option<String>> {
        Ok(self
            .db
            .prepare_cached(
                "SELECT fingerprint FROM conversations WHERE source=? AND agent=? AND external_id=?",
            )?
            .query_row(params![source.as_str(), agent, external_id], |row| row.get(0))
            .optional()?)
    }

    /// Adds or updates one conversation. An older copy never replaces a newer one, and pieces
    /// whose text did not change keep their vectors. Returns whether anything was written.
    pub fn save(&mut self, conversation: &Conversation, fingerprint: &str) -> Result<bool> {
        let source = conversation.source.as_str();
        let tx = self.db.transaction()?;
        let existing: Option<(i64, i64, String)> = tx
            .prepare_cached("SELECT id,updated_at,fingerprint FROM conversations WHERE source=? AND agent=? AND external_id=?")?
            .query_row(
                params![source, conversation.agent, conversation.external_id],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
            )
            .optional()?;
        if existing.as_ref().is_some_and(|(_, updated_at, stored)| {
            *updated_at > conversation.updated_at || stored == fingerprint
        }) {
            return Ok(false);
        }
        let id: i64 = tx.query_row(
            "INSERT INTO conversations(source,agent,external_id,title,created_at,updated_at,fingerprint,message_count) VALUES(?,?,?,?,?,?,?,?)
             ON CONFLICT(source,agent,external_id) DO UPDATE SET title=excluded.title,updated_at=excluded.updated_at,fingerprint=excluded.fingerprint,message_count=excluded.message_count RETURNING id",
            params![source, conversation.agent, conversation.external_id, conversation.title, conversation.created_at, conversation.updated_at, fingerprint, conversation.messages.len() as i64],
            |row| row.get(0),
        )?;
        // Sessions already have a full reader of their own; only website chats need one here.
        if conversation.source != Source::Sessions {
            tx.execute("DELETE FROM messages WHERE conversation_id=?", [id])?;
            let mut insert = tx.prepare_cached(
                "INSERT INTO messages(conversation_id,position,role,created_at,text) VALUES(?,?,?,?,?)",
            )?;
            for (position, message) in conversation.messages.iter().enumerate() {
                insert.execute(params![
                    id,
                    position as i64,
                    message.role,
                    message.created_at,
                    message.text
                ])?;
            }
        }
        let mut old: HashMap<(i64, String), Vec<i64>> = HashMap::new();
        {
            let mut select =
                tx.prepare_cached("SELECT id,position,text FROM chunks WHERE conversation_id=?")?;
            let mut rows = select.query([id])?;
            while let Some(row) = rows.next()? {
                old.entry((row.get(1)?, row.get(2)?))
                    .or_default()
                    .push(row.get(0)?);
            }
            let mut insert = tx.prepare_cached(
                "INSERT INTO chunks(conversation_id,position,text) VALUES(?,?,?)",
            )?;
            for key in chunks(&conversation.messages) {
                if old.get_mut(&key).and_then(Vec::pop).is_none() {
                    insert.execute(params![id, key.0, key.1])?;
                }
            }
            let mut delete = tx.prepare_cached("DELETE FROM chunks WHERE id=?")?;
            for chunk in old.into_values().flatten() {
                delete.execute([chunk])?;
            }
        }
        tx.commit()?;
        Ok(true)
    }

    pub fn pending(&self, limit: usize) -> Result<Vec<PendingChunk>> {
        let mut select = self.db.prepare_cached(
            "SELECT k.id,c.title||char(10)||k.text FROM chunks k JOIN conversations c ON c.id=k.conversation_id WHERE k.embedded=0 ORDER BY k.id LIMIT ?",
        )?;
        let rows = select.query_map([limit as i64], |row| {
            Ok(PendingChunk {
                id: row.get(0)?,
                text: row.get(1)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    /// Stores vectors by chunk id; a chunk that was replaced meanwhile is skipped.
    pub fn set_vectors(&mut self, vectors: &[(i64, Vec<f32>)]) -> Result<()> {
        let tx = self.db.transaction()?;
        {
            let mut insert = tx.prepare_cached(
                "INSERT OR REPLACE INTO vectors(chunk_id,source,data) SELECT k.id,c.source,?2 FROM chunks k JOIN conversations c ON c.id=k.conversation_id WHERE k.id=?1",
            )?;
            let mut mark = tx.prepare_cached("UPDATE chunks SET embedded=1 WHERE id=?")?;
            for (id, vector) in vectors {
                insert.execute(params![id, encode(vector)])?;
                mark.execute([id])?;
            }
        }
        Ok(tx.commit()?)
    }

    pub fn totals(&self) -> Result<Totals> {
        let count = |sql: &str| self.db.query_row(sql, [], |row| row.get::<_, i64>(0));
        let mut totals = Totals {
            chunks: count("SELECT COUNT(*) FROM chunks")?,
            vectors: count("SELECT COUNT(*) FROM vectors")?,
            ..Totals::default()
        };
        let mut select = self
            .db
            .prepare_cached("SELECT source,COUNT(*) FROM conversations GROUP BY source")?;
        let mut rows = select.query([])?;
        while let Some(row) = rows.next()? {
            match row.get::<_, String>(0)?.as_str() {
                "claude" => totals.claude = row.get(1)?,
                "chatgpt" => totals.chatgpt = row.get(1)?,
                "sessions" => totals.sessions = row.get(1)?,
                _ => (),
            }
        }
        let names: HashMap<String, String> = crate::agents::catalog(0)
            .into_iter()
            .map(|agent| (agent.name, agent.display_name))
            .collect();
        let mut select = self.db.prepare_cached(
            "SELECT agent,COUNT(*) FROM conversations WHERE source='sessions' GROUP BY agent ORDER BY COUNT(*) DESC,agent",
        )?;
        totals.sessions_by_agent = select
            .query_map([], |row| {
                let agent: String = row.get(0)?;
                Ok(AgentSessions {
                    agent: names.get(&agent).cloned().unwrap_or(agent),
                    sessions: row.get(1)?,
                })
            })?
            .collect::<rusqlite::Result<_>>()?;
        Ok(totals)
    }

    pub fn list(&self, source: Source, offset: i64, limit: i64) -> Result<Vec<ConversationHead>> {
        let mut select = self.db.prepare_cached(
            "SELECT id,source,title,created_at,updated_at,message_count FROM conversations WHERE source=? ORDER BY updated_at DESC,id DESC LIMIT ? OFFSET ?",
        )?;
        let rows = select.query_map(params![source.as_str(), limit, offset], head)?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    pub fn conversation(&self, id: i64) -> Result<Option<(ConversationHead, Vec<StoredMessage>)>> {
        let Some(found) = self
            .db
            .query_row(
                "SELECT id,source,title,created_at,updated_at,message_count FROM conversations WHERE id=? AND source<>'sessions'",
                [id],
                head,
            )
            .optional()?
        else {
            return Ok(None);
        };
        let mut select = self.db.prepare_cached(
            "SELECT role,created_at,text,sources_json FROM messages WHERE conversation_id=? ORDER BY position",
        )?;
        let messages = select
            .query_map([id], |row| {
                Ok(StoredMessage {
                    role: row.get(0)?,
                    created_at: row.get(1)?,
                    text: row.get(2)?,
                    sources: row
                        .get::<_, Option<String>>(3)?
                        .and_then(|json| serde_json::from_str(&json).ok()),
                })
            })?
            .collect::<rusqlite::Result<_>>()?;
        Ok(Some((found, messages)))
    }

    /// Keeps one question and its answer, starting a new chat when `id` is `None`.
    pub fn save_answer(
        &mut self,
        source: Source,
        id: Option<i64>,
        exchange: &Exchange,
    ) -> Result<i64> {
        let Exchange {
            external_id,
            at,
            question,
            answer,
            sources,
        } = exchange;
        let tx = self.db.transaction()?;
        let id = match id {
            Some(id) => id,
            None => {
                let title = question.lines().next().unwrap_or("");
                tx.execute(
                    "INSERT INTO conversations(source,agent,external_id,title,created_at,updated_at,fingerprint,message_count) VALUES(?,'',?,?,?,?,'',0)",
                    params![source.as_str(), external_id, clip(title, 90), at, at],
                )?;
                tx.last_insert_rowid()
            }
        };
        for (role, text, sources) in [
            ("user", *question, None),
            ("assistant", *answer, Some(sources.to_string())),
        ] {
            tx.execute(
                "INSERT INTO messages(conversation_id,position,role,created_at,text,sources_json) SELECT ?1,COALESCE(MAX(position)+1,0),?2,?3,?4,?5 FROM messages WHERE conversation_id=?1",
                params![id, role, at, text, sources],
            )?;
        }
        tx.execute(
            "UPDATE conversations SET updated_at=?,message_count=message_count+2 WHERE id=?",
            params![at, id],
        )?;
        tx.commit()?;
        Ok(id)
    }

    /// Finds matching pieces. Quotes and `*` ask for exact words, so those searches use words
    /// only; anything else blends meaning (when a query vector is given) with word matches.
    pub fn search(
        &self,
        query: &str,
        vector: Option<&[f32]>,
        sources: &[Source],
        limit: usize,
    ) -> Result<Vec<Hit>> {
        let exact = wants_exact_words(query);
        let filter = sources
            .iter()
            .map(|source| format!("'{}'", source.as_str()))
            .collect::<Vec<_>>()
            .join(",");
        let mut scores: HashMap<i64, f64> = HashMap::new();
        let mut blend = |ids: Vec<i64>| {
            for (rank, id) in ids.into_iter().enumerate() {
                *scores.entry(id).or_default() += 1.0 / (60.0 + rank as f64);
            }
        };
        if let Some(words) = word_query(query, exact) {
            let mut select = self.db.prepare(&format!(
                "SELECT f.rowid FROM chunk_fts f JOIN chunks k ON k.id=f.rowid JOIN conversations c ON c.id=k.conversation_id WHERE chunk_fts MATCH ? AND c.source IN ({filter}) ORDER BY bm25(chunk_fts) LIMIT ?",
            ))?;
            blend(
                select
                    .query_map(params![words, CANDIDATES as i64], |row| row.get(0))?
                    .collect::<rusqlite::Result<_>>()?,
            );
        }
        if let Some(vector) = vector.filter(|_| !exact) {
            blend(self.nearest(&encode(vector), &filter)?);
        }
        let mut ranked: Vec<_> = scores.into_iter().collect();
        ranked.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(&b.0)));
        let mut select = self.db.prepare_cached(
            "SELECT k.id,c.id,c.source,c.agent,c.external_id,c.title,c.updated_at,k.position,k.text FROM chunks k JOIN conversations c ON c.id=k.conversation_id WHERE k.id=?",
        )?;
        let mut hits = Vec::new();
        let mut per_conversation: HashMap<i64, usize> = HashMap::new();
        for (id, _) in ranked {
            if hits.len() == limit {
                break;
            }
            let hit = select.query_row([id], |row| {
                Ok(Hit {
                    chunk_id: row.get(0)?,
                    conversation_id: row.get(1)?,
                    source: row.get(2)?,
                    agent: row.get(3)?,
                    external_id: row.get(4)?,
                    title: row.get(5)?,
                    updated_at: row.get(6)?,
                    position: row.get(7)?,
                    text: row.get(8)?,
                })
            })?;
            let seen = per_conversation.entry(hit.conversation_id).or_default();
            if *seen < HITS_PER_CONVERSATION {
                *seen += 1;
                hits.push(hit);
            }
        }
        Ok(hits)
    }

    fn nearest(&self, query: &[u8], filter: &str) -> Result<Vec<i64>> {
        let mut select = self.db.prepare(&format!(
            "SELECT chunk_id,data FROM vectors WHERE source IN ({filter})"
        ))?;
        let mut rows = select.query([])?;
        let mut best = BinaryHeap::with_capacity(CANDIDATES + 1);
        while let Some(row) = rows.next()? {
            let score = similarity(query, row.get_ref(1)?.as_blob()?);
            best.push(Reverse(((score * 1e6) as i64, row.get::<_, i64>(0)?)));
            if best.len() > CANDIDATES {
                best.pop();
            }
        }
        Ok(best
            .into_sorted_vec()
            .into_iter()
            .map(|Reverse((_, id))| id)
            .collect())
    }
}

fn head(row: &rusqlite::Row) -> rusqlite::Result<ConversationHead> {
    Ok(ConversationHead {
        id: row.get(0)?,
        source: row.get(1)?,
        title: row.get(2)?,
        created_at: row.get(3)?,
        updated_at: row.get(4)?,
        message_count: row.get(5)?,
    })
}

/// Joins short neighbouring messages and splits long ones, so each piece carries some context.
fn chunks(messages: &[Entry]) -> Vec<(i64, String)> {
    let mut out: Vec<(i64, String)> = Vec::new();
    let mut open = false;
    for (position, message) in messages.iter().enumerate() {
        let text = format!("{}: {}", message.role, without_blobs(&message.text));
        let mut rest = text.as_str();
        while !rest.is_empty() {
            let mut end = clip(rest, CHUNK_BYTES).len();
            if end < rest.len()
                && let Some(space) = rest[..end].rfind(['\n', ' ']).filter(|at| *at > end / 2)
            {
                end = space;
            }
            let (piece, tail) = rest.split_at(end);
            match out.last_mut() {
                Some((_, last)) if open && last.len() + piece.len() < CHUNK_BYTES => {
                    last.push_str("\n\n");
                    last.push_str(piece.trim());
                }
                _ => out.push((position as i64, piece.trim().to_owned())),
            }
            open = true;
            rest = tail.trim_start();
        }
    }
    out.retain(|(_, text)| !text.is_empty());
    out
}

/// Embedded images and other encoded data are long unbroken strings with nothing to search.
fn without_blobs(text: &str) -> String {
    text.split_inclusive(char::is_whitespace)
        .map(|word| if word.len() > 400 { "[data] " } else { word })
        .collect()
}

/// One byte per dimension, scaled to the largest value; cosine similarity ignores the scale.
fn encode(vector: &[f32]) -> Vec<u8> {
    let peak = vector
        .iter()
        .fold(f32::EPSILON, |peak, x| peak.max(x.abs()));
    vector
        .iter()
        .map(|x| (x / peak * 127.0).round() as i8 as u8)
        .collect()
}

fn similarity(a: &[u8], b: &[u8]) -> f64 {
    if a.len() != b.len() {
        return -1.0;
    }
    let (mut dot, mut aa, mut bb) = (0i32, 0i32, 0i32);
    for (a, b) in a.iter().zip(b) {
        let (a, b) = (i32::from(*a as i8), i32::from(*b as i8));
        dot += a * b;
        aa += a * a;
        bb += b * b;
    }
    f64::from(dot) / (f64::from(aa) * f64::from(bb)).sqrt().max(1.0)
}

pub fn wants_exact_words(query: &str) -> bool {
    query.contains(['"', '*'])
}

fn word_query(query: &str, exact: bool) -> Option<String> {
    let mut terms = Vec::new();
    for (index, section) in query.split('"').enumerate() {
        if index % 2 == 1 {
            if section.chars().any(char::is_alphanumeric) {
                terms.push(format!("\"{section}\""));
            }
            continue;
        }
        for word in section.split_whitespace() {
            let prefix = word.ends_with('*');
            let parts: Vec<_> = word
                .split(|c: char| !c.is_alphanumeric() && c != '_')
                .filter(|part| !part.is_empty())
                .collect();
            if !parts.is_empty() {
                terms.push(format!(
                    "\"{}\"{}",
                    parts.join(" "),
                    if prefix { "*" } else { "" }
                ));
            }
        }
    }
    (!terms.is_empty()).then(|| terms.join(if exact { " AND " } else { " OR " }))
}
