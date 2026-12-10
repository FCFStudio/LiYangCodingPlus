-- 课程数据结构升级（2026-12-10）
-- 本地执行：npx wrangler d1 execute liyang-db --local --file=./db/lesson/migrate-20261210.sql
-- 远程执行：npx wrangler d1 execute liyang-db --remote --file=./db/lesson/migrate-20261210.sql
-- 说明：ADD COLUMN 只能执行一次；若列已存在，请跳过下面前三条语句后继续执行其余语句。

ALTER TABLE lessons ADD COLUMN intro TEXT DEFAULT '';
ALTER TABLE lessons ADD COLUMN homework TEXT DEFAULT '';
ALTER TABLE lessons ADD COLUMN tags TEXT DEFAULT '';

-- 清理第一、二课重复的讲义记录（保留 id 1、2）
DELETE FROM lesson_files WHERE id IN (4, 5, 6, 7);

-- 第一、二课讲义改用完整 URL（lesson_files 表结构保持不变）
UPDATE lesson_files
SET file_name = 'https://resources.5aqima.com/resource/auxiliaryMaterials/d516900cb67a45b586afe02b9586d183.pdf?attname=%E8%AF%BE%E5%A0%82%E8%AE%B2%E4%B9%89.pdf'
WHERE lesson_id = '1';

UPDATE lesson_files
SET file_name = 'https://resources.5aqima.com/resource/auxiliaryMaterials/878a123e78cd4f979c0c20317cc57ab2.pdf?attname=%E8%AF%BE%E5%A0%82%E8%AE%B2%E4%B9%89.pdf'
WHERE lesson_id = '2';
