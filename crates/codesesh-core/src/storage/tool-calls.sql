CREATE INDEX IF NOT EXISTS idx_message_tools_calls
  ON message_tools(source_node_id, agent_name, session_id, tool_name, calls, errors);
INSERT INTO message_tools(source_node_id, agent_name, session_id, message_index, tool_name, calls, errors)
  SELECT m.source_node_id, m.agent_name, m.session_id, m.message_index,
         lower(trim(json_extract(tool.value, '$.tool'))) AS name,
         COUNT(*),
         SUM(COALESCE(json_extract(tool.value, '$.state.status'), '') = 'error')
  FROM messages m
  JOIN json_each(CASE WHEN json_valid(m.tool_metadata_json) THEN m.tool_metadata_json ELSE '[]' END) tool
  WHERE m.tool_metadata_json IS NOT NULL AND COALESCE(name, '') <> ''
  GROUP BY 1, 2, 3, 4, 5
  ON CONFLICT(source_node_id, agent_name, session_id, message_index, tool_name)
    DO UPDATE SET calls = excluded.calls, errors = excluded.errors;
