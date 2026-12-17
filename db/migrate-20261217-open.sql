-- 2026-12-17 OPEN 功能迁移：多语言题解 / 用户推荐题解 / 用户反馈
-- 本地：npx wrangler d1 execute liyang-db --local --file=./db/migrate-20261217-open.sql
-- 线上：npx wrangler d1 execute liyang-db --remote --file=./db/migrate-20261217-open.sql
-- 全部 CREATE IF NOT EXISTS，可重复执行。

CREATE TABLE IF NOT EXISTS problem_solutions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    problem_id TEXT NOT NULL,
    language   TEXT NOT NULL DEFAULT 'cpp',
    code       TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_problem_solutions_pid ON problem_solutions (problem_id);

CREATE TABLE IF NOT EXISTS user_solutions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    problem_id TEXT NOT NULL,
    language   TEXT NOT NULL DEFAULT 'cpp',
    code       TEXT NOT NULL,
    note       TEXT DEFAULT '',
    ip         TEXT DEFAULT '',
    status     TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_user_solutions_status ON user_solutions (status);

CREATE TABLE IF NOT EXISTS feedbacks (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    content    TEXT NOT NULL,
    contact    TEXT DEFAULT '',
    ip         TEXT DEFAULT '',
    status     TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_feedbacks_status ON feedbacks (status);

-- 把旧的单条 problems.solution 迁移为一条 C++ 题解（仅当该题尚无题解时）
INSERT INTO problem_solutions (problem_id, language, code, sort_order)
SELECT p.id, 'cpp', p.solution, 0
FROM problems p
WHERE p.solution IS NOT NULL AND p.solution <> ''
  AND NOT EXISTS (SELECT 1 FROM problem_solutions ps WHERE ps.problem_id = p.id);
