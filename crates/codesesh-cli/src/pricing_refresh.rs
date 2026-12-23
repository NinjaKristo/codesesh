use anyhow::Result;
use codesesh_core::{pricing::PricingSnapshot, runtime::Runtime};

pub fn reprice_history(
    runtime: &Runtime,
    snapshot: PricingSnapshot,
) -> tokio::task::JoinHandle<Result<()>> {
    let runtime = runtime.clone();
    // Repricing must finish even if the browser that changed prices disconnects between batches.
    tokio::spawn(async move {
        let result = runtime.reprice_all(snapshot).await;
        if let Err(error) = &result
            && let Some(logger) = crate::logging::current()
        {
            logger.warn(
                "pricing.history.error",
                &serde_json::json!({"error":format!("{error:#}")}),
            );
        }
        result
    })
}
