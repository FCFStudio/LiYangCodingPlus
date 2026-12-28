-- OPEN 论坛：帖子与评论（均支持 Markdown 文本，由前端 /md.js 渲染；无点赞功能）
-- 执行：npx wrangler d1 execute liyang-db --local --file=./db/migrate-20261228-forum.sql
--       npx wrangler d1 execute liyang-db --remote --yes --file=./db/migrate-20261228-forum.sql

CREATE TABLE IF NOT EXISTS forum_posts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL,
    author     TEXT DEFAULT '',
    ip         TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS forum_comments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id    INTEGER NOT NULL,
    author     TEXT DEFAULT '',
    content    TEXT NOT NULL,
    ip         TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_forum_comments_post ON forum_comments (post_id);
