use super::{State, error};
use crate::brain::{Brain, client::Client};
use axum::{
    Json,
    extract::{Path, Query, State as AxumState},
    http::StatusCode,
    response::{IntoResponse, Response},
};
use codesesh_core::brain::Source;
use serde::Deserialize;
use serde_json::json;
use std::sync::Arc;

const PAGE: i64 = 50;
const MAX_QUESTION_BYTES: usize = 32 * 1024;

fn brain(state: &State) -> Result<&Arc<Brain>, Box<Response>> {
    state.brain.as_ref().ok_or_else(|| {
        Box::new(error(
            StatusCode::NOT_FOUND,
            "The second brain is only available on this computer",
        ))
    })
}

fn failed(problem: &anyhow::Error) -> Response {
    error(StatusCode::BAD_REQUEST, &format!("{problem:#}"))
}

fn searchable(sources: Option<Vec<Source>>) -> Vec<Source> {
    let mut sources = sources.unwrap_or_default();
    sources.retain(|source| Source::SEARCHABLE.contains(source));
    if sources.is_empty() {
        sources = Source::SEARCHABLE.to_vec();
    }
    sources
}

pub async fn status(AxumState(state): AxumState<Arc<State>>) -> Response {
    let brain = match brain(&state) {
        Ok(brain) => brain,
        Err(response) => return *response,
    };
    match brain.totals().await {
        Ok(totals) => Json(json!({
            "totals": totals,
            "progress": brain.progress(),
            "clients": {"claude": Client::Claude.installed(), "chatgpt": Client::Chatgpt.installed()},
        }))
        .into_response(),
        Err(problem) => failed(&problem),
    }
}

pub async fn exports(AxumState(state): AxumState<Arc<State>>) -> Response {
    let brain = match brain(&state) {
        Ok(brain) => brain,
        Err(response) => return *response,
    };
    match brain.exports().await {
        Ok(exports) => Json(json!({"exports": exports})).into_response(),
        Err(problem) => failed(&problem),
    }
}

#[derive(Deserialize)]
pub struct ImportRequest {
    path: String,
}

pub async fn import(
    AxumState(state): AxumState<Arc<State>>,
    Json(request): Json<ImportRequest>,
) -> Response {
    let brain = match brain(&state) {
        Ok(brain) => brain,
        Err(response) => return *response,
    };
    match brain.import(&request.path) {
        Ok(()) => (StatusCode::ACCEPTED, Json(json!({"started": true}))).into_response(),
        Err(problem) => failed(&problem),
    }
}

#[derive(Deserialize)]
pub struct ListRequest {
    source: Source,
    #[serde(default)]
    offset: i64,
}

pub async fn list(
    AxumState(state): AxumState<Arc<State>>,
    Query(request): Query<ListRequest>,
) -> Response {
    let brain = match brain(&state) {
        Ok(brain) => brain,
        Err(response) => return *response,
    };
    let offset = request.offset.max(0);
    match brain
        .read(move |store| store.list(request.source, offset, PAGE + 1))
        .await
    {
        Ok(mut items) => {
            let more = items.len() as i64 > PAGE;
            items.truncate(PAGE as usize);
            Json(json!({"conversations": items, "nextOffset": more.then_some(offset + PAGE)}))
                .into_response()
        }
        Err(problem) => failed(&problem),
    }
}

pub async fn conversation(
    AxumState(state): AxumState<Arc<State>>,
    Path(id): Path<i64>,
) -> Response {
    let brain = match brain(&state) {
        Ok(brain) => brain,
        Err(response) => return *response,
    };
    match brain.read(move |store| store.conversation(id)).await {
        Ok(Some((head, messages))) => {
            Json(json!({"conversation": head, "messages": messages})).into_response()
        }
        Ok(None) => error(StatusCode::NOT_FOUND, "That chat no longer exists"),
        Err(problem) => failed(&problem),
    }
}

#[derive(Deserialize)]
pub struct SearchRequest {
    query: String,
    sources: Option<Vec<Source>>,
}

pub async fn search(
    AxumState(state): AxumState<Arc<State>>,
    Json(request): Json<SearchRequest>,
) -> Response {
    let brain = match brain(&state) {
        Ok(brain) => brain,
        Err(response) => return *response,
    };
    if request.query.trim().is_empty() || request.query.len() > MAX_QUESTION_BYTES {
        return error(StatusCode::BAD_REQUEST, "Type something to search for");
    }
    match brain
        .search(request.query, None, searchable(request.sources), 30)
        .await
    {
        Ok((hits, by_meaning)) => {
            Json(json!({"hits": hits, "byMeaning": by_meaning})).into_response()
        }
        Err(problem) => failed(&problem),
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AskRequest {
    client: Client,
    question: String,
    conversation_id: Option<i64>,
    sources: Option<Vec<Source>>,
}

pub async fn ask(
    AxumState(state): AxumState<Arc<State>>,
    Json(request): Json<AskRequest>,
) -> Response {
    let brain = match brain(&state) {
        Ok(brain) => brain,
        Err(response) => return *response,
    };
    let question = request.question.trim().to_owned();
    if question.is_empty() || question.len() > MAX_QUESTION_BYTES {
        return error(StatusCode::BAD_REQUEST, "Type a question of up to 32 KB");
    }
    match brain
        .ask(
            request.client,
            question,
            request.conversation_id,
            searchable(request.sources),
        )
        .await
    {
        Ok(answer) => Json(json!({"conversationId": answer.conversation_id, "answer": answer.text, "sources": answer.sources})).into_response(),
        Err(problem) => failed(&problem),
    }
}
