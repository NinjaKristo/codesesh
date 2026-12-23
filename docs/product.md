# CodeSesh product definition

This document defines what CodeSesh does, what it does not do, and how trade-offs are made. `README.md` is the authority on features; `CONTEXT.md` is the authority on terms.

## Positioning and users

CodeSesh reads the native history of AI coding agents on this machine (or on several self-hosted machines), normalizes it into unified sessions, and lets users browse, search and analyze them in a Web UI. It also provides a local read-only CLI (`search` / `show` / `usage`) and a stdio MCP interface for searching, reading a single session's history and viewing usage. It does not rewrite Agent data or perform tasks for an Agent. The target user is an individual developer who uses several AI coding agents. Users who need an always-on service or multi-machine aggregation use Hub/Worker mode.

## Core jobs

A new capability must clearly belong to one of these three, or it is not built:

- **Find**: locate a conversation across Agents and projects (search, project groups, file activity, bookmarks).
- **See**: check usage, cost and the content of the work (Dashboard, tokens/cost, smart tags, receipts).
- **Reuse**: bring history back into current work (full replay, Markdown copy, resume commands, local CLI search and read-only MCP).

## Goals and non-goals

Goals: zero-configuration discovery; data stays with the user (no account or cloud telemetry); faithful presentation of sources (unknown stays unknown, recorded values are distinguished from estimates); usable with large histories (time window first, resumable backfill in the background); standalone and Hub/Worker modes share the same data semantics.

Explicitly out of scope:

- Team collaboration, multiple users, permissions and accounts, or official cloud sync.
- Running commands or continuing sessions remotely on a Worker.
- Multiple Hubs, multi-primary replication or general task scheduling.
- Changing or deleting an Agent's original history.
- Automatically merging the same session from different machines.
- AI summaries, scores or recommendations of session content.
- Parsing and showing image content as a goal (binary/base64 may be omitted, keeping a text placeholder or reference).

## Trade-off principles

- **Adding an Agent**: requires real format samples that cover usage, tools and deletion behavior. State missing capabilities honestly in the support matrix.
- **Exclusive modes, retained data**: one data directory runs either standalone or Hub/Worker mode. Switching keeps history and user state.
- **Archive retention**: keep collected sessions after a source directory or Agent is removed; never silently clear history.
- **Measure performance**: see [engineering/performance.md](./engineering/performance.md). Heavy frontend dependencies are lazy-loaded by route.
