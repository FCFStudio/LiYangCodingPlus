-- 反馈所属站点：main=主站问题，exp=exp站问题
-- 执行：npx wrangler d1 execute liyang-db --local --file=./db/migrate-20270101-feedback-site.sql
--       npx wrangler d1 execute liyang-db --remote --yes --file=./db/migrate-20270101-feedback-site.sql

ALTER TABLE feedbacks ADD COLUMN site TEXT NOT NULL DEFAULT 'main';
