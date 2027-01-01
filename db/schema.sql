-- 励洋辅助站 D1 表结构
-- 执行：npx wrangler d1 execute liyang-db --local --file=./db/schema.sql
--       npx wrangler d1 execute liyang-db --remote --file=./db/schema.sql

-- 题目主表：题面内容存 Markdown（题目描述/输入格式/输出格式/提示）
CREATE TABLE IF NOT EXISTS problems (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    description   TEXT DEFAULT '',
    input_format  TEXT DEFAULT '',
    output_format TEXT DEFAULT '',
    hint          TEXT DEFAULT '',
    solution      TEXT DEFAULT '',
    sort_order    INTEGER DEFAULT 0,
    updated_at    TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 题解（一题多题解，每条带语言；language 取 cpp/python/java/c 等稳定键）
CREATE TABLE IF NOT EXISTS problem_solutions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    problem_id TEXT NOT NULL,
    language   TEXT NOT NULL DEFAULT 'cpp',
    code       TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_problem_solutions_pid ON problem_solutions (problem_id);

-- 用户提交的推荐题解（匿名，记录 IP 防刷；status: pending/approved/rejected）
CREATE TABLE IF NOT EXISTS user_solutions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    problem_id TEXT NOT NULL,
    language   TEXT NOT NULL DEFAULT 'cpp',
    code       TEXT NOT NULL,
    note       TEXT DEFAULT '',
    ip         TEXT DEFAULT '',
    status     TEXT NOT NULL DEFAULT 'pending',
    site       TEXT NOT NULL DEFAULT 'main',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_user_solutions_status ON user_solutions (status);

-- 用户反馈与疑问（匿名，记录 IP 防刷）
CREATE TABLE IF NOT EXISTS feedbacks (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    content    TEXT NOT NULL,
    contact    TEXT DEFAULT '',
    ip         TEXT DEFAULT '',
    status     TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_feedbacks_status ON feedbacks (status);

-- 题目标签（一题多标签）
CREATE TABLE IF NOT EXISTS problem_tags (
    problem_id TEXT NOT NULL,
    tag        TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    PRIMARY KEY (problem_id, tag)
);

-- 题目样例（一题多组，按 sort_order 排序）
CREATE TABLE IF NOT EXISTS problem_samples (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    problem_id TEXT NOT NULL,
    input      TEXT DEFAULT '',
    output     TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
);

-- 课程主表：id 为课程编号（对应 URL 的 ?id=），title 为课时名（如「第一课」）
-- intro / content / homework 为 Markdown 文本；tags 以英文逗号分隔存储
CREATE TABLE IF NOT EXISTS lessons (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL DEFAULT '',
    name       TEXT NOT NULL,
    status     TEXT DEFAULT '',
    intro      TEXT DEFAULT '',
    content    TEXT DEFAULT '',
    homework   TEXT DEFAULT '',
    tags       TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0,
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 课程讲义文件（文件本身放在 public/lesson/files/ 下，这里只存链接与显示名）
CREATE TABLE IF NOT EXISTS lesson_files (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    lesson_id  TEXT NOT NULL,
    file_name  TEXT NOT NULL,
    label      TEXT DEFAULT '下载课堂讲义',
    tip        TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
);

-- 首页公告：id 自增（不用手填），按 date 排序（date 统一写 年-月-日）
CREATE TABLE IF NOT EXISTS announcements (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    content    TEXT NOT NULL,
    date       TEXT DEFAULT ''
);

-- 站点元信息（开站日期等）
CREATE TABLE IF NOT EXISTS site_meta (
    key   TEXT PRIMARY KEY,
    value TEXT
);

-- 站点访问记录：每次页面访问写一行，用于统计近七天/本月访问量
-- visit_date 存 YYYY-MM-DD（本地时间），由 middleware 写入
CREATE TABLE IF NOT EXISTS site_visits (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    visit_date TEXT NOT NULL,
    path       TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_site_visits_date ON site_visits (visit_date);
CREATE INDEX IF NOT EXISTS idx_problem_tags_pid ON problem_tags (problem_id);
CREATE INDEX IF NOT EXISTS idx_problem_samples_pid ON problem_samples (problem_id);
CREATE INDEX IF NOT EXISTS idx_lesson_files_lid ON lesson_files (lesson_id);

-- 管理员提交的变更申请：保存后不直接生效，由开发者确认后应用到正式数据
CREATE TABLE IF NOT EXISTS admin_changes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    method     TEXT NOT NULL,
    path       TEXT NOT NULL,
    body       TEXT DEFAULT '',
    before_body TEXT DEFAULT '',
    status     TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    applied_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_admin_changes_status ON admin_changes (status);

-- OPEN 论坛：帖子与评论（Markdown 文本，无点赞功能）
CREATE TABLE IF NOT EXISTS forum_posts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL,
    author     TEXT DEFAULT '',
    ip         TEXT DEFAULT '',
    pinned     INTEGER NOT NULL DEFAULT 0,
    pinned_at  TEXT DEFAULT '',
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
CREATE INDEX IF NOT EXISTS idx_forum_posts_pinned ON forum_posts (pinned, pinned_at);

-- 首页“最近新增的问题和课程”隐藏标记：新建题目/课程时由触发器自动打标（只保留每类最新 6 条）
CREATE TABLE IF NOT EXISTS recent_flags (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    kind       TEXT NOT NULL,
    item_id    TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    UNIQUE (kind, item_id)
);

CREATE TRIGGER IF NOT EXISTS trg_problems_recent_insert
AFTER INSERT ON problems
BEGIN
    DELETE FROM recent_flags WHERE kind = 'problem' AND item_id = NEW.id;
    INSERT INTO recent_flags (kind, item_id) VALUES ('problem', NEW.id);
    DELETE FROM recent_flags
    WHERE kind = 'problem'
      AND id NOT IN (SELECT id FROM recent_flags WHERE kind = 'problem' ORDER BY id DESC LIMIT 6);
END;

CREATE TRIGGER IF NOT EXISTS trg_problems_recent_rename
AFTER UPDATE OF id ON problems
BEGIN
    UPDATE recent_flags SET item_id = NEW.id WHERE kind = 'problem' AND item_id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_problems_recent_delete
AFTER DELETE ON problems
BEGIN
    DELETE FROM recent_flags WHERE kind = 'problem' AND item_id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_lessons_recent_insert
AFTER INSERT ON lessons
BEGIN
    DELETE FROM recent_flags WHERE kind = 'lesson' AND item_id = NEW.id;
    INSERT INTO recent_flags (kind, item_id) VALUES ('lesson', NEW.id);
    DELETE FROM recent_flags
    WHERE kind = 'lesson'
      AND id NOT IN (SELECT id FROM recent_flags WHERE kind = 'lesson' ORDER BY id DESC LIMIT 6);
END;

CREATE TRIGGER IF NOT EXISTS trg_lessons_recent_rename
AFTER UPDATE OF id ON lessons
BEGIN
    UPDATE recent_flags SET item_id = NEW.id WHERE kind = 'lesson' AND item_id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_lessons_recent_delete
AFTER DELETE ON lessons
BEGIN
    DELETE FROM recent_flags WHERE kind = 'lesson' AND item_id = OLD.id;
END;
