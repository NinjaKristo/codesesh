use super::DashboardOptions;
use crate::{
    session_list::{SessionTreeView, in_window},
    wire::{DashboardAgentToolStat, DashboardToolStat},
};
use rusqlite::{Connection, params};
use std::collections::{HashMap, HashSet};

#[derive(Default)]
struct AgentTools {
    sessions: usize,
    tools: HashMap<String, (u64, u64)>,
}

/// Tool calls per agent for the sessions a dashboard covers. Sub-sessions count too: an agent
/// that delegates its work should not look like it calls fewer tools.
pub(crate) fn tool_calls_by_agent(
    connection: &Connection,
    tree: &SessionTreeView<'_>,
    options: &DashboardOptions<'_>,
) -> rusqlite::Result<Vec<DashboardAgentToolStat>> {
    let covered: HashSet<(&str, &str, &str)> = tree
        .sessions
        .iter()
        .filter(|session| {
            options.scope.matches(session)
                && in_window(session.time_updated, options.from, Some(options.to))
        })
        .map(|session| {
            let reference = &session.reference;
            (
                reference.source_node_id.as_str(),
                reference.agent_name.as_str(),
                reference.session_id.as_str(),
            )
        })
        .collect();
    let mut agents: HashMap<String, AgentTools> = HashMap::new();
    let mut statement = connection.prepare_cached(
        "SELECT t.source_node_id,t.agent_name,t.session_id,t.tool_name,SUM(t.calls),SUM(t.errors) \
         FROM sessions s CROSS JOIN message_tools t \
           ON t.source_node_id=s.source_node_id AND t.agent_name=s.agent_name AND t.session_id=s.session_id \
         WHERE s.publication_id IS NULL AND s.time_updated>=?1 AND s.time_updated<=?2 \
         GROUP BY s.rowid,t.tool_name ORDER BY s.rowid",
    )?;
    let mut rows = statement.query(params![options.from.unwrap_or(f64::MIN), options.to])?;
    let mut previous: Option<(String, String, String)> = None;
    while let Some(row) = rows.next()? {
        let node = row.get_ref(0)?.as_str()?;
        let agent = row.get_ref(1)?.as_str()?;
        let session = row.get_ref(2)?.as_str()?;
        if !covered.contains(&(node, agent, session)) {
            continue;
        }
        if !agents.contains_key(agent) {
            agents.insert(agent.to_owned(), AgentTools::default());
        }
        let entry = agents.get_mut(agent).expect("agent was just inserted");
        if previous
            .as_ref()
            .is_none_or(|(n, a, s)| n != node || a != agent || s != session)
        {
            entry.sessions += 1;
            previous = Some((node.to_owned(), agent.to_owned(), session.to_owned()));
        }
        let (calls, errors) = entry.tools.entry(row.get(3)?).or_default();
        *calls += row.get::<_, i64>(4)?.max(0) as u64;
        *errors += row.get::<_, i64>(5)?.max(0) as u64;
    }
    let mut result: Vec<_> = agents
        .into_iter()
        .map(|(agent, entry)| {
            let mut tools: Vec<_> = entry
                .tools
                .into_iter()
                .map(|(tool, (calls, errors))| DashboardToolStat {
                    tool,
                    calls,
                    errors,
                })
                .collect();
            tools.sort_by(|a, b| b.calls.cmp(&a.calls).then_with(|| a.tool.cmp(&b.tool)));
            DashboardAgentToolStat {
                agent,
                sessions: entry.sessions,
                calls: tools.iter().map(|tool| tool.calls).sum(),
                errors: tools.iter().map(|tool| tool.errors).sum(),
                tools,
            }
        })
        .collect();
    result.sort_by(|a, b| b.calls.cmp(&a.calls).then_with(|| a.agent.cmp(&b.agent)));
    Ok(result)
}
