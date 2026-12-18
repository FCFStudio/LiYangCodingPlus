-- 管理员变更移交：保存后不直接生效，由开发者确认后应用
CREATE TABLE IF NOT EXISTS admin_changes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    method     TEXT NOT NULL,
    path       TEXT NOT NULL,
    body       TEXT DEFAULT '',
    status     TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    applied_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_admin_changes_status ON admin_changes (status);
