CREATE VIRTUAL TABLE IF NOT EXISTS message_vocab USING fts5vocab(message_fts, row);
CREATE VIRTUAL TABLE IF NOT EXISTS session_title_vocab USING fts5vocab(session_title_fts, row);
