/**
 * 时间解析与拆分工具（东八区语义，按日历日期处理，不依赖本机时区）。
 */

const DATETIME_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}):(\d{2}))?$/;

export interface ParsedTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function parseTime(input: string, kind: "start" | "end"): ParsedTime {
  const m = DATETIME_RE.exec(input.trim());
  if (!m) {
    throw new Error("时间格式错误，应为 yyyy-MM-dd HH:mm:ss 或 yyyy-MM-dd");
  }
  const [, y, mo, d, h, mi, s] = m;
  const year = Number(y);
  const month = Number(mo);
  const day = Number(d);
  const hour = h === undefined ? (kind === "start" ? 0 : 23) : Number(h);
  const minute = mi === undefined ? (kind === "start" ? 0 : 59) : Number(mi);
  const second = s === undefined ? (kind === "start" ? 0 : 59) : Number(s);

  const dt = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new Error("时间格式错误，应为 yyyy-MM-dd HH:mm:ss 或 yyyy-MM-dd");
  }
  return { year, month, day, hour, minute, second };
}

export function formatDateTime(p: ParsedTime): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
}

export function formatDate(p: ParsedTime): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function compareTime(a: ParsedTime, b: ParsedTime): number {
  const ka = a.year * 1e10 + a.month * 1e8 + a.day * 1e6 + a.hour * 1e4 + a.minute * 1e2 + a.second;
  const kb = b.year * 1e10 + b.month * 1e8 + b.day * 1e6 + b.hour * 1e4 + b.minute * 1e2 + b.second;
  return ka - kb;
}

/** 学年：9 月至次年 8 月，返回如 "2026-2027"。 */
export function schoolYearOf(p: ParsedTime): string {
  return p.month >= 9 ? `${p.year}-${p.year + 1}` : `${p.year - 1}-${p.year}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function addDays(p: ParsedTime, days: number): ParsedTime {
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + days));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: p.hour,
    minute: p.minute,
    second: p.second,
  };
}

function toEpoch(p: ParsedTime): number {
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) / 1000;
}

/**
 * 将 [start, end] 拆成多段，每段满足：
 * 1) 时间跨度不超过半年（正好 6 个月允许，按日历月/日判定）
 * 2) 落在同一学年内（9 月—次年 8 月）
 *
 * 段间按整日 23:59:59 → 次日 00:00:00 无缝衔接，无重叠无遗漏。
 */
export function splitTimeRanges(
  start: ParsedTime,
  end: ParsedTime,
): Array<{ startTime: string; endTime: string }> {
  if (compareTime(start, end) > 0) {
    throw new Error("开始时间不能晚于结束时间");
  }

  // 半年边界：起点 +6 个月；若目标月天数不足，则取目标月最后一天
  const halfYearBoundary = (p: ParsedTime): ParsedTime => {
    const total = p.year * 12 + (p.month - 1) + 6;
    const year = Math.floor(total / 12);
    const month = (total % 12) + 1;
    const day = Math.min(p.day, daysInMonth(year, month));
    return { year, month, day, hour: 23, minute: 59, second: 59 };
  };

  // 学年末：8 月 31 日
  const schoolYearEnd = (p: ParsedTime): ParsedTime => ({
    year: p.month >= 9 ? p.year + 1 : p.year,
    month: 8,
    day: 31,
    hour: 23,
    minute: 59,
    second: 59,
  });

  const ranges: Array<{ startTime: string; endTime: string }> = [];
  let cursor = { ...start };
  const endSec = toEpoch(end);

  while (toEpoch(cursor) <= endSec) {
    const limit = compareTime(halfYearBoundary(cursor), schoolYearEnd(cursor)) < 0
      ? halfYearBoundary(cursor)
      : schoolYearEnd(cursor);
    // 段终点：limit 与 end 中更早者，且不得早于本段起点
    const segEnd = compareTime(limit, end) < 0 ? limit : end;
    const effectiveEnd = compareTime(segEnd, cursor) < 0 ? cursor : segEnd;

    ranges.push({
      startTime: formatDateTime(cursor),
      endTime: formatDateTime(effectiveEnd),
    });

    if (compareTime(effectiveEnd, end) >= 0) break;
    // 下一段从「limit 所在日 + 1 天」的 00:00:00 开始，保证整日不拆分
    const next = addDays(limit, 1);
    cursor = { ...next, hour: 0, minute: 0, second: 0 };
  }

  return ranges;
}

export function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

export function dedupeStrings(items: readonly string[]): string[] {
  return [...new Set(items)];
}
