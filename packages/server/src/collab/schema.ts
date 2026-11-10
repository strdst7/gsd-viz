export const COLLAB_MIGRATION_V1 = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  author TEXT NOT NULL,
  avatar TEXT,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  parent_id TEXT,
  FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_comments_entity ON comments(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id);

CREATE TABLE IF NOT EXISTS annotations (
  id TEXT PRIMARY KEY,
  file_path TEXT NOT NULL,
  anchor_type TEXT NOT NULL,
  anchor_target TEXT NOT NULL,
  anchor_offset INTEGER,
  text TEXT NOT NULL,
  author TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_annotations_file ON annotations(file_path);

CREATE TABLE IF NOT EXISTS mentions (
  id TEXT PRIMARY KEY,
  comment_id TEXT NOT NULL,
  username TEXT NOT NULL,
  acknowledged INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_mentions_user_ack ON mentions(username, acknowledged);

CREATE TABLE IF NOT EXISTS custom_coordinates (
  node_id TEXT NOT NULL,
  view_type TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (node_id, view_type)
);

CREATE INDEX IF NOT EXISTS idx_custom_coords_view ON custom_coordinates(view_type);
`;
