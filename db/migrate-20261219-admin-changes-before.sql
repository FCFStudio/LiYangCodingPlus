-- 为管理员改动记录补充修改前快照
ALTER TABLE admin_changes ADD COLUMN before_body TEXT DEFAULT '';
