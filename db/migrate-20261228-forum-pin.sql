-- OPEN 论坛：帖子置顶字段（首页「最近活跃与置顶的帖子」卡片使用）
-- 执行：npx wrangler d1 execute liyang-db --local --file=./db/migrate-20261228-forum-pin.sql
--       npx wrangler d1 execute liyang-db --remote --yes --file=./db/migrate-20261228-forum-pin.sql

ALTER TABLE forum_posts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;
ALTER TABLE forum_posts ADD COLUMN pinned_at TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_forum_posts_pinned ON forum_posts (pinned, pinned_at);
