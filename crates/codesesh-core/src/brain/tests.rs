use super::*;
use serde_json::{Value, json};
use std::io::Write;

fn chatgpt_chat(updated: f64, last: &str) -> Value {
    json!({"conversation_id":"g1","title":"Garden pump","create_time":1000.0,"update_time":updated,"current_node":"c",
      "mapping":{
        "root":{"message":null,"parent":null},
        "s":{"parent":"root","message":{"author":{"role":"system"},"content":{"content_type":"text","parts":["hidden rules"]}}},
        "a":{"parent":"s","message":{"author":{"role":"user"},"create_time":1000.0,"content":{"content_type":"text","parts":["How do I size a pump?"]}}},
        "old":{"parent":"a","message":{"author":{"role":"assistant"},"content":{"content_type":"text","parts":["abandoned reply"]}}},
        "t":{"parent":"a","message":{"author":{"role":"assistant"},"content":{"content_type":"thoughts","thoughts":[]}}},
        "c":{"parent":"t","message":{"author":{"role":"assistant"},"content":{"content_type":"multimodal_text","parts":[last,{"asset_pointer":"file://x"}]}}}}})
}

fn claude_chat() -> Value {
    json!({"uuid":"c1","name":"","created_at":"2026-01-02T03:04:05.000Z","updated_at":"2026-01-02T04:04:05Z","chat_messages":[
      {"sender":"human","created_at":"2026-01-02T03:04:05Z","text":"old field","content":[{"type":"text","text":"Read my notes"}],"attachments":[{"file_name":"notes.txt","extracted_content":"zebra crossing"}]},
      {"sender":"assistant","created_at":"2026-01-02T03:05:05Z","content":[{"type":"thinking","thinking":"private"},{"type":"tool_use","name":"artifacts","input":{"content":"print(1)"}},{"type":"text","text":"Done"}]}]})
}

fn export(path: &Path, files: &[(&str, Value)]) {
    let mut zip = zip::ZipWriter::new(std::fs::File::create(path).unwrap());
    for (name, value) in files {
        zip.start_file(*name, zip::write::SimpleFileOptions::default())
            .unwrap();
        zip.write_all(value.to_string().as_bytes()).unwrap();
    }
    zip.finish().unwrap();
}

fn chat(id: &str, source: Source, updated_at: i64, texts: &[&str]) -> Conversation {
    Conversation {
        source,
        agent: String::new(),
        external_id: id.into(),
        title: format!("Chat {id}"),
        created_at: 1,
        updated_at,
        messages: texts
            .iter()
            .filter_map(|text| Entry::new("user", 1, text))
            .collect(),
    }
}

fn store() -> (tempfile::TempDir, BrainStore) {
    let dir = tempfile::tempdir().unwrap();
    let store = BrainStore::open(&dir.path().join("brain.db")).unwrap();
    (dir, store)
}

#[test]
fn reads_both_website_exports_and_ignores_other_zips() {
    let dir = tempfile::tempdir().unwrap();
    let both = dir.path().join("export.zip");
    export(
        &both,
        &[
            (
                "conversations-000.json",
                json!([chatgpt_chat(2000.0, "Use 20 litres")]),
            ),
            (
                "data/conversations.json",
                json!([claude_chat(), {"unknown":true}]),
            ),
            ("shared_conversations.json", json!({"not":"a list"})),
        ],
    );
    let mut found = Vec::new();
    read_export(&both, &mut |chat| {
        found.push(chat);
        Ok(())
    })
    .unwrap();
    assert!(is_export(&both));
    assert_eq!(found.len(), 2);
    let texts = |chat: &Conversation| {
        chat.messages
            .iter()
            .map(|m| format!("{}={}", m.role, m.text))
            .collect::<Vec<_>>()
    };
    assert_eq!(found[0].source, Source::Chatgpt);
    assert_eq!(
        texts(&found[0]),
        [
            "user=How do I size a pump?",
            "assistant=Use 20 litres\n[attachment]"
        ]
    );
    assert_eq!(found[0].updated_at, 2_000_000);
    assert_eq!(found[1].title, "Untitled chat");
    assert_eq!(
        texts(&found[1]),
        [
            "user=Read my notes\n[file notes.txt]\nzebra crossing",
            "assistant=[tool artifacts]\nprint(1)\nDone"
        ]
    );
    let other = dir.path().join("other.zip");
    export(&other, &[("readme.json", json!([]))]);
    assert!(!is_export(&other));
    assert!(read_export(&other, &mut |_| Ok(())).is_err());
}

#[test]
fn an_older_export_never_replaces_a_newer_chat_and_unchanged_pieces_keep_vectors() {
    let (_dir, mut store) = store();
    let long = "alpha ".repeat(300);
    assert!(
        store
            .save(&chat("a", Source::Claude, 10, &[&long, &long]), "v1")
            .unwrap()
    );
    let ids: Vec<_> = store.pending(50).unwrap().iter().map(|c| c.id).collect();
    store
        .set_vectors(
            &ids.iter()
                .map(|id| (*id, vec![1.0, 0.0]))
                .collect::<Vec<_>>(),
        )
        .unwrap();
    assert!(
        !store
            .save(&chat("a", Source::Claude, 5, &["stale"]), "v0")
            .unwrap()
    );
    assert!(
        !store
            .save(&chat("a", Source::Claude, 10, &[&long, &long]), "v1")
            .unwrap()
    );
    assert!(
        store
            .save(&chat("a", Source::Claude, 11, &[&long, &long, &long]), "v2")
            .unwrap()
    );
    let totals = store.totals().unwrap();
    assert_eq!(totals.claude, 1);
    assert!(totals.vectors >= ids.len() as i64 - 1 && totals.vectors < totals.chunks);
}

#[test]
fn search_blends_meaning_with_words_and_respects_sources() {
    let (_dir, mut store) = store();
    store
        .save(
            &chat("pump", Source::Chatgpt, 1, &["water moves uphill"]),
            "1",
        )
        .unwrap();
    store
        .save(
            &chat("tax", Source::Claude, 1, &["quarterly invoice needle"]),
            "1",
        )
        .unwrap();
    store
        .save(&chat("asked", Source::AskClaude, 1, &["needle"]), "1")
        .unwrap();
    let vectors: Vec<_> = store
        .pending(9)
        .unwrap()
        .iter()
        .map(|c| {
            (
                c.id,
                if c.text.contains("uphill") {
                    vec![0.9, 0.1]
                } else {
                    vec![0.0, 1.0]
                },
            )
        })
        .collect();
    store.set_vectors(&vectors).unwrap();
    let titles = |query: &str, vector: Option<&[f32]>, sources: &[Source]| {
        store
            .search(query, vector, sources, 5)
            .unwrap()
            .into_iter()
            .map(|hit| hit.external_id)
            .collect::<Vec<_>>()
    };
    let all = &Source::SEARCHABLE;
    assert_eq!(titles("irrigation", Some(&[1.0, 0.0]), all)[0], "pump");
    assert_eq!(titles("needle", None, all), ["tax"]);
    assert!(titles("needl", None, all).is_empty());
    assert_eq!(titles("needl*", Some(&[1.0, 0.0]), all), ["tax"]);
    assert_eq!(titles("\"invoice needle\"", None, all), ["tax"]);
    assert!(titles("\"needle invoice\"", None, all).is_empty());
    assert!(titles("needle", None, &[Source::Chatgpt]).is_empty());
    assert!(titles("\" OR ( *", None, all).is_empty());
}

#[test]
fn pieces_stay_small_keep_all_words_and_drop_encoded_data() {
    let text = format!("start {} {} end", "é".repeat(150), "wörd ".repeat(900));
    let blob = "A".repeat(5000);
    let pieces = chunks(&chat("x", Source::Claude, 1, &["hi", &text, &blob]).messages);
    assert!(pieces.iter().all(|(_, piece)| piece.len() <= CHUNK_BYTES));
    let words: usize = pieces.iter().map(|(_, p)| p.matches("wörd").count()).sum();
    assert_eq!(words, 900);
    assert!(pieces[0].1.starts_with("user: hi") && !pieces.iter().any(|(_, p)| p.contains("AAAA")));
}

#[test]
fn reads_sessions_whose_times_have_fractions() {
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(
        r#"CREATE TABLE sessions(source_node_id,agent_name,session_id,title,time_created INTEGER,time_updated INTEGER,activity_time INTEGER,message_count);
        CREATE TABLE messages(source_node_id,agent_name,session_id,message_index,role,time_created INTEGER,parts_json,parts_format_version);
        INSERT INTO sessions VALUES('local','pi','s','T',10.5,20.25,20.25,1);
        INSERT INTO messages VALUES('local','pi','s',0,'assistant',11.5,'[{"type":"text","text":"Hello"},{"type":"tool","tool":"bash","state":{"status":"completed","input":{"command":"ls"},"output":"a.txt"}}]',1);"#,
    )
    .unwrap();
    let stamps = crate::storage::session_stamps(&db).unwrap();
    assert_eq!((stamps[0].created_at, stamps[0].updated_at), (10, 20));
    let text = crate::storage::session_text(&db, &stamps[0]).unwrap();
    assert_eq!(text[0].created_at, 11);
    assert_eq!(text[0].text, "Hello\n[tool bash] \nls\na.txt");
}

#[test]
fn answers_are_kept_as_one_growing_chat() {
    let (_dir, mut store) = store();
    let sources = json!([{"title":"Pump"}]);
    let none = json!([]);
    let exchange = |at, question, answer, sources| Exchange {
        external_id: "x",
        at,
        question,
        answer,
        sources,
    };
    let first = exchange(5, "Why?\nmore", "Because", &sources);
    let id = store.save_answer(Source::AskChatgpt, None, &first).unwrap();
    let second = exchange(6, "And?", "So", &none);
    store
        .save_answer(Source::AskChatgpt, Some(id), &second)
        .unwrap();
    let (head, messages) = store.conversation(id).unwrap().unwrap();
    assert_eq!((head.title.as_str(), head.message_count), ("Why?", 4));
    assert_eq!(messages[1].sources, Some(sources.clone()));
    assert_eq!(messages[3].text, "So");
}
