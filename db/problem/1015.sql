-- 运行：npx wrangler d1 execute liyang-db --remote --yes --file=./db/problem/1015.sql
INSERT INTO problems (id, name, description, input_format, output_format, hint, solution, sort_order)
VALUES (
  '1015',
  '【编程入门】鸡兔同笼问题',
  '鸡兔同笼问题：一个笼子里面有鸡若干只，兔若干只。共有头50个，共有腿160条。求鸡兔各多少只？',
  '无',
  '两个整数，在一行。
  鸡的只数 兔的只数 中间空格隔开！',
  '',
  '#include <bits/stdc++.h>
using namespace std;
int main(){
    cout<<"20 30";
    return 0;
}
',                                    -- 题解（纯 C++ 代码，前端自动高亮）
  1015                                   -- 排序值：填和题号一样的数字（列表按题号由小到大自动排序）
);
-- 【增加示例】要两个标签就再加一行：INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1015', '入门', 2);
INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1015', '编程入门', 1);
INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1015', '需要找规律的循环（无需）', 2);
INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1015', '单测试点', 3);
-- ③ 样例（【增加示例】要多组样例就复制这一行，sort_order 填第几组：1、2、3…）
-- INSERT INTO problem_samples (problem_id, input, output, sort_order) VALUES ('1002', '5', '2.283', 1);