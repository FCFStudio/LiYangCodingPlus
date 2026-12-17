// 题解语言白名单：稳定键 -> 显示名。前后台共用，避免各处硬编码不一致。
export const SOLUTION_LANGUAGES = [
  { key: "cpp", label: "C++" },
  { key: "python", label: "Python" },
  { key: "java", label: "Java" },
  { key: "c", label: "C" },
];

export function isLanguage(value) {
  const key = String(value == null ? "" : value);
  return SOLUTION_LANGUAGES.some((l) => l.key === key);
}

export function languageLabel(value) {
  const key = String(value == null ? "" : value);
  const found = SOLUTION_LANGUAGES.find((l) => l.key === key);
  return found ? found.label : key;
}
