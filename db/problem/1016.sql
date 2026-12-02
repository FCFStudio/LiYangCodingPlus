-- 运行：npx wrangler d1 execute liyang-db --remote --yes --file=./db/problem/1016.sql
INSERT INTO problems (id, name, description, input_format, output_format, hint, solution, sort_order)
VALUES (
  '1016',
  '【编程入门】买小猫小狗',
  '某动物饲养中心用X元专款购买小狗(每只A元)和小猫(每只B元)两种小动物。
  要求专款专用,(至少猫狗各一),正好用完?请求出方案的总数。如没有请输出0.',
  '输入一行，只有三个整数.分别为X,A,B. ( 100 < X < 32768; 1 <= A, B <= 100 )',
  '输出只有一行（这意味着末尾有一个回车符号），包括1个整数。',
  '',
  '#include <iostream>
using namespace std;
int main() {
    int X, A, B;
    cin >> X >> A >> B;
    int count = 0;
    for (int x = 1; A * x < X; ++x) {
        int rem = X - A * x;
        if (rem % B == 0 && rem / B >= 1) {
            ++count;
        }
    }
    cout << count << endl;
    return 0;
}
',                                    -- 题解（纯 C++ 代码，前端自动高亮）
  1016                                   -- 排序值：填和题号一样的数字（列表按题号由小到大自动排序）
);
-- 【增加示例】要两个标签就再加一行：INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1016', '入门', 2);
INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1016', '编程入门', 1);
INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1016', '需要找规律的循环', 2);
-- ③ 样例（【增加示例】要多组样例就复制这一行，sort_order 填第几组：1、2、3…）
INSERT INTO problem_samples (problem_id, input, output, sort_order) VALUES ('1016', '1700 31 21', '3', 1);