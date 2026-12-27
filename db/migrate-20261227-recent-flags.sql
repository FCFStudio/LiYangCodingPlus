-- 首页“最近新增的问题和课程”隐藏标记：
-- 新建题目/课程时由触发器自动打标（用户不可见），每个类别只保留最近 6 条，更早的自动去掉标记。
-- 执行：npx wrangler d1 execute liyang-db --local --file=./db/migrate-20261227-recent-flags.sql
--       npx wrangler d1 execute liyang-db --remote --yes --file=./db/migrate-20261227-recent-flags.sql

CREATE TABLE IF NOT EXISTS recent_flags (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    kind       TEXT NOT NULL,                -- problem / lesson
    item_id    TEXT NOT NULL,                -- 题目编号 / 课程编号
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    UNIQUE (kind, item_id)
);

-- 新增题目：打标并只保留最新 6 道题目的标记
CREATE TRIGGER IF NOT EXISTS trg_problems_recent_insert
AFTER INSERT ON problems
BEGIN
    DELETE FROM recent_flags WHERE kind = 'problem' AND item_id = NEW.id;
    INSERT INTO recent_flags (kind, item_id) VALUES ('problem', NEW.id);
    DELETE FROM recent_flags
    WHERE kind = 'problem'
      AND id NOT IN (SELECT id FROM recent_flags WHERE kind = 'problem' ORDER BY id DESC LIMIT 6);
END;

-- 题目改编号：标记跟着编号走
CREATE TRIGGER IF NOT EXISTS trg_problems_recent_rename
AFTER UPDATE OF id ON problems
BEGIN
    UPDATE recent_flags SET item_id = NEW.id WHERE kind = 'problem' AND item_id = OLD.id;
END;

-- 删除题目：一并去掉标记
CREATE TRIGGER IF NOT EXISTS trg_problems_recent_delete
AFTER DELETE ON problems
BEGIN
    DELETE FROM recent_flags WHERE kind = 'problem' AND item_id = OLD.id;
END;

-- 新增课程：打标并只保留最新 6 门课程的标记
CREATE TRIGGER IF NOT EXISTS trg_lessons_recent_insert
AFTER INSERT ON lessons
BEGIN
    DELETE FROM recent_flags WHERE kind = 'lesson' AND item_id = NEW.id;
    INSERT INTO recent_flags (kind, item_id) VALUES ('lesson', NEW.id);
    DELETE FROM recent_flags
    WHERE kind = 'lesson'
      AND id NOT IN (SELECT id FROM recent_flags WHERE kind = 'lesson' ORDER BY id DESC LIMIT 6);
END;

-- 课程改编号：标记跟着编号走
CREATE TRIGGER IF NOT EXISTS trg_lessons_recent_rename
AFTER UPDATE OF id ON lessons
BEGIN
    UPDATE recent_flags SET item_id = NEW.id WHERE kind = 'lesson' AND item_id = OLD.id;
END;

-- 删除课程：一并去掉标记
CREATE TRIGGER IF NOT EXISTS trg_lessons_recent_delete
AFTER DELETE ON lessons
BEGIN
    DELETE FROM recent_flags WHERE kind = 'lesson' AND item_id = OLD.id;
END;

-- 现有数据初始化（仅当该类别还没有任何标记时执行）：
-- 题目取 1xxx 常规题号中最新的 6 道（4xxx 为早期收录的其他题库题，不算最近新增）；
-- 按题号从小到大写入，题号大的后写入、在首页排在更前面。课程取现有最新 6 门。
INSERT OR IGNORE INTO recent_flags (kind, item_id)
SELECT 'problem', id FROM (
    SELECT id FROM problems
    WHERE CAST(id AS INTEGER) BETWEEN 1000 AND 1999
    ORDER BY CAST(id AS INTEGER) DESC
    LIMIT 6
)
WHERE NOT EXISTS (SELECT 1 FROM recent_flags WHERE kind = 'problem')
ORDER BY CAST(id AS INTEGER) ASC;

INSERT OR IGNORE INTO recent_flags (kind, item_id)
SELECT 'lesson', id FROM (
    SELECT id FROM lessons
    ORDER BY CAST(id AS INTEGER) DESC
    LIMIT 6
)
WHERE NOT EXISTS (SELECT 1 FROM recent_flags WHERE kind = 'lesson')
ORDER BY CAST(id AS INTEGER) ASC;
