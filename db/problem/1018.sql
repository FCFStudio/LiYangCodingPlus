-- 运行：npx wrangler d1 execute liyang-db --remote --yes --file=./db/problem/1018.sql
INSERT INTO problems (id, name, description, input_format, output_format, hint, solution, sort_order)
VALUES (
  '1018',
  '【编程入门】三角形类别',
  '输入三个整数，以这三个数为边长，判断是否构成三角形；若不能输出"no",若构成三角形，进一步判断它们构的是：锐角三角形或直角三角形或钝角三角形.分别输出"ruijiao","zhijiao","dunjiao"',
  '三个整数',
  '一个字符串',
  '两个短边的平方和等于一个长边的平方时为直角三角形 两个短边的平方和小于一个长边的平方时为钝角三角形 两个短边的平方和大于一个长边的平方时为锐角三角形',
  '#include <bits/stdc++.h>
using namespace std;
int main() {
    long long n, m, nm;
    cin >> n >> m >> nm;
    if (n + m > nm && m + nm > n && n + nm > m) {
        long long t = max({n, m, nm});
        long long f = min({n, m, nm});
        long long s = n + m + nm - t - f;
        long long f2 = f * f, s2 = s * s, t2 = t * t;
        if (f2 + s2 == t2) {
            cout << "zhijiao";
        } else if (f2 + s2 < t2) {
            cout << "dunjiao";
        } else {
            cout << "ruijiao";
        }
    } else {
        cout << "no";
    }
    return 0;
}
',                                    -- 题解（纯 C++ 代码，前端自动高亮）
  1018                                   -- 排序值：填和题号一样的数字（列表按题号由小到大自动排序）
);
-- 【增加示例】要两个标签就再加一行：INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1018', '入门', 2);
INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1018', '编程入门', 1);
INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES ('1018', '分支问题', 2);
-- ③ 样例（【增加示例】要多组样例就复制这一行，sort_order 填第几组：1、2、3…）
INSERT INTO problem_samples (problem_id, input, output, sort_order) VALUES ('1018', '3 4 5', 'zhijiao', 1);