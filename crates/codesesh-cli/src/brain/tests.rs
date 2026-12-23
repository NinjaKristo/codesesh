use super::*;
use axum::{Json, Router, routing::post};

async fn fake_ollama() -> String {
    let app = Router::new().route(
        "/api/embed",
        post(|Json(body): Json<Value>| async move {
            let vectors: Vec<_> = body["input"]
                .as_array()
                .unwrap()
                .iter()
                .map(|text| {
                    let water = text.as_str().unwrap().contains("water")
                        || text.as_str().unwrap().contains("irrigation");
                    if water { [1.0, 0.0] } else { [0.0, 1.0] }
                })
                .collect();
            Json(json!({"embeddings": vectors}))
        }),
    );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = listener.local_addr().unwrap();
    tokio::spawn(async move { axum::serve(listener, app).await });
    format!("http://{address}")
}

fn chat(id: &str, text: &str) -> Conversation {
    Conversation {
        source: Source::Claude,
        agent: String::new(),
        external_id: id.into(),
        title: id.into(),
        created_at: 1,
        updated_at: 1,
        messages: Entry::new("user", 1, text).into_iter().collect(),
    }
}

#[tokio::test]
async fn searches_by_meaning_and_falls_back_to_words_without_ollama() {
    let dir = tempfile::tempdir().unwrap();
    let url = fake_ollama().await;
    let mut brain = Brain::open(dir.path().join("b.db"), dir.path().into(), &url).unwrap();
    brain
        .write(|store| {
            store.save(&chat("pump", "water goes up"), "1")?;
            store.save(&chat("tax", "invoice"), "1")
        })
        .await
        .unwrap();
    brain.make_vectors().await.unwrap();
    let all = Source::SEARCHABLE.to_vec();
    let (hits, meaning) = brain
        .search("irrigation".into(), None, all.clone(), 5)
        .await
        .unwrap();
    assert!(meaning && hits[0].title == "pump");
    brain.ollama = "http://127.0.0.1:9".into();
    let (hits, meaning) = brain.search("invoice".into(), None, all, 5).await.unwrap();
    assert!(!meaning && hits.len() == 1 && hits[0].title == "tax");
}

#[tokio::test]
async fn import_refuses_paths_that_are_not_local_zip_files() {
    let dir = tempfile::tempdir().unwrap();
    let brain = Arc::new(Brain::open(dir.path().join("b.db"), dir.path().into(), OLLAMA).unwrap());
    let text = dir.path().join("a.txt");
    std::fs::write(&text, "x").unwrap();
    for path in [r"\\server\share\a.zip", "a.zip", text.to_str().unwrap()] {
        assert!(brain.import(path).is_err(), "{path}");
    }
    assert!(brain.exports().await.unwrap().is_empty());
}

#[test]
fn only_a_subscription_sign_in_is_accepted() {
    let claude = |method: &str, provider: &str| {
        Client::Claude.on_subscription(&format!(
            r#"{{"loggedIn":true,"authMethod":"{method}","apiProvider":"{provider}"}}"#
        ))
    };
    assert!(claude("claude.ai", "firstParty"));
    assert!(!claude("api_key", "firstParty") && !claude("claude.ai", "bedrock"));
    assert!(Client::Chatgpt.on_subscription("Logged in using ChatGPT\n"));
    assert!(!Client::Chatgpt.on_subscription("Logged in using an API key"));
    for key in [
        "ANTHROPIC_API_KEY",
        "OPENAI_API_KEY",
        "CODEX_API_KEY",
        "CLAUDE_CODE_USE_BEDROCK",
    ] {
        assert!(client::billed_or_nested(key), "{key}");
    }
    assert!(!client::billed_or_nested("CODEX_HOME") && !client::billed_or_nested("PATH"));
}

#[test]
fn reads_answers_and_problems_from_both_programs() {
    let ok = r#"{"type":"result","is_error":false,"result":"Hello"}"#;
    assert_eq!(Client::Claude.answer(ok).unwrap(), "Hello");
    let limit = r#"{"type":"result","is_error":true,"result":"Usage limit reached"}"#;
    assert_eq!(
        Client::Claude.answer(limit).unwrap_err().to_string(),
        "Usage limit reached"
    );
    let codex = "{\"type\":\"error\",\"message\":\"Reconnecting\"}\n{\"type\":\"item.completed\",\"item\":{\"type\":\"agent_message\",\"text\":\"Hi\"}}\n{\"type\":\"turn.completed\"}";
    assert_eq!(Client::Chatgpt.answer(codex).unwrap(), "Hi");
    assert!(Client::Chatgpt.answer("").is_err());
}

#[test]
fn prompts_carry_excerpts_without_secrets() {
    let hit = Hit {
        chunk_id: 1,
        conversation_id: 1,
        source: "sessions".into(),
        agent: "codex".into(),
        external_id: "x".into(),
        title: "Deploy".into(),
        updated_at: 0,
        position: 0,
        text: "token ghp_abcdefghijklmnopqrstuvwxyz0123 and DB_PASSWORD=hunter22 and the tokens used: 5000".into(),
    };
    let text = prompt(
        "What did I decide?",
        [("user", "before")].into_iter(),
        &[hit],
    );
    assert!(text.contains("title=\"Deploy\"") && text.contains("from=\"codex\""));
    assert!(text.contains("Earlier, user: before") && text.contains("tokens used: 5000"));
    assert!(!text.contains("ghp_") && !text.contains("hunter22"));
}
