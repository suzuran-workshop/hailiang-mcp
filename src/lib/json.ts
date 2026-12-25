/**
 * 安全 JSON 解析：把超出 JS 安全整数范围的整数字面量转为字符串，
 * 避免 19 位雪花 ID（classId / dingdingClassId / studentId 等）精度丢失。
 */

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

/** 在字符串之外扫描，找到数字字面量并判断是否超过安全整数范围。 */
export function parseJsonPreservingBigInt(text: string): unknown {
  const patched = quoteUnsafeIntegers(text);
  return JSON.parse(patched);
}

function quoteUnsafeIntegers(text: string): string {
  let out = "";
  let i = 0;
  const n = text.length;
  let inString = false;

  while (i < n) {
    const ch = text[i]!;
    if (inString) {
      out += ch;
      if (ch === "\\") {
        out += text[i + 1] ?? "";
        i += 2;
        continue;
      }
      if (ch === '"') inString = false;
      i++;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      i++;
      continue;
    }
    // 数字字面量：前一个字符不能是标识符/数值的一部分（JSON 中已由语法保证）
    if (ch === "-" || (ch >= "0" && ch <= "9")) {
      let j = i + 1;
      while (j < n && /[0-9.eE+\-]/.test(text[j]!)) j++;
      const raw = text.slice(i, j);
      if (/^-?\d+$/.test(raw)) {
        const big = BigInt(raw);
        if (big > MAX_SAFE || big < MIN_SAFE) {
          out += `"${raw}"`;
        } else {
          out += raw;
        }
      } else {
        out += raw;
      }
      i = j;
      continue;
    }
    out += ch;
    i++;
  }

  return out;
}
