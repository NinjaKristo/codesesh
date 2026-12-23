# CodeSesh domain terms

CodeSesh normalizes the native history of several local AI coding agents into sessions that can be discovered, searched and browsed in one place.

- **Agent**: a local AI coding tool that produces and owns native coding session history.
- **Session Source**: one native session record held by an Agent (a file, directory or database record).
- **Session**: a coding conversation produced by one Agent and normalized by CodeSesh for unified browsing.
- **Session ID**: the opaque identifier an Agent gives a Session in its own namespace. It is not globally unique and must not be parsed for meaning.
- **Session Reference**: the composite identity that uniquely identifies a Session, `(source_node_id, agent_name, session_id)`. The local node may be omitted on the wire and deserializes to `local`.
- **Session Hierarchy**: parent-child relations expressed by a Session Reference and `parent_reference`. Sessions with a missing parent or a cycle are kept as unattached entries.
- **Session Head**: a lightweight summary for lists, grouping, search and statistics, without full message bodies. Its statistics belong to that Session only and exclude descendants.
- **Identified Session Head**: a Session Head whose `Project Identity` was completed by the shared projection. Persistence, Live Snapshot and public list contracts accept only this completed form (Rust `SessionHead.project_identity` and SQLite `project_identity_kind`/`key` are both required).
- **Inclusive Session Stats**: totals derived from the Session Hierarchy, counting the target Session and each attachable descendant exactly once.
- **Session Detail**: the full normalized messages and tool activity used for replay.
- **Project Identity**: the composite identity `(kind, key)` that groups one code project across Agents.
- **Project Group**: the set of Session Heads that share a Project Identity.
- **Live Snapshot**: an immutable view of Session Heads and derived statistics, published after persistence commits.
- **Session Alias**: a display name the user gives a Session Reference. It does not change identity.
- **Bookmark**: an entry the user marked as a favorite. Its identity is always the Session Reference.
- **Smart Tag**: a work-type label derived automatically from Session content.
- **File Activity**: a normalized summary of reads, edits, writes and deletes of file paths in a Session.
- **Hub**: the runtime role that stores, queries and shows Sessions from several source nodes and maintains user state.
- **Source Node**: the persistent identity of a Session source, independent of whether a collector is running. History still belongs to the node when it is offline or collection is disabled.
- **Worker**: the runtime role that collects Sessions on a source machine and reliably uploads them to a paired Hub.
