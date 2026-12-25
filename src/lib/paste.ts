export type ParsedLecture = { title: string; minutes: number; guessed: boolean };

export type ParseResult = {
  lectures: ParsedLecture[];
  guessedCount: number; // 시간을 못 찾아 기본 길이로 채운 강의 수
};

// "12:34", "1:02:30" → 분(올림 없이 반올림, 최소 1분)
function clockToMinutes(h: string | undefined, m: string, s: string | undefined) {
  const hasHour = s !== undefined;
  const hours = hasHour ? Number(h) : 0;
  const mins = hasHour ? Number(m) : Number(h);
  const secs = hasHour ? Number(s) : Number(m);
  return Math.max(1, Math.round(hours * 60 + mins + secs / 60));
}

const CLOCK = String.raw`(\d{1,2}):(\d{2})(?::(\d{2}))?`;
const KOREAN = String.raw`(?:(\d{1,2})\s*시간)?\s*(?:(\d{1,3})\s*분)?`;

const clockOnly = new RegExp(String.raw`^[\s(\[]*${CLOCK}[\s)\]]*$`);
const clockAtEnd = new RegExp(String.raw`[\s(\[\-|·•]+${CLOCK}[\s)\]]*$`);
const clockAtStart = new RegExp(String.raw`^[\s(\[]*${CLOCK}[\s)\]]+`);
const koreanOnly = new RegExp(String.raw`^[\s(\[]*${KOREAN}[\s)\]]*$`);
const koreanAtEnd = new RegExp(String.raw`[\s(\[\-|·•]+${KOREAN}[\s)\]]*$`);

type Found = { minutes: number; rest: string } | null;

function clockMatch(m: RegExpMatchArray): number {
  // 정규식 그룹: (1)=시 또는 분, (2)=분 또는 초, (3)=초(있으면 시:분:초)
  return clockToMinutes(m[1], m[2], m[3]);
}

function koreanMatch(m: RegExpMatchArray): number | null {
  const h = m[1] ? Number(m[1]) : 0;
  const min = m[2] ? Number(m[2]) : 0;
  const total = h * 60 + min;
  return total > 0 ? total : null;
}

/** 한 줄에서 강의 시간을 찾는다. 찾으면 시간 표현을 뺀 나머지(제목)도 돌려준다 */
function findDuration(line: string): Found {
  let m = line.match(clockAtEnd);
  if (m && m.index !== undefined) return { minutes: clockMatch(m), rest: line.slice(0, m.index) };
  m = line.match(clockAtStart);
  if (m) return { minutes: clockMatch(m), rest: line.slice(m[0].length) };
  m = line.match(koreanAtEnd);
  if (m && m.index !== undefined) {
    const minutes = koreanMatch(m);
    if (minutes) return { minutes, rest: line.slice(0, m.index) };
  }
  return null;
}

const cleanTitle = (s: string) =>
  s
    .replace(/^[\s\-|·•.)\]]+/, "")
    .replace(/[\s\-|·•(\[]+$/, "")
    .trim();

// "챕터 1", "Section 2", "파트3:" 같은 구획 제목 (강의가 아니다)
const HEADING_WORD = "(?:챕터|chapter|chap|섹션|section|sec|파트|part|단원|unit)";
const HEADING_PREFIX = new RegExp("^" + HEADING_WORD + "\\.?\\s*\\d*", "i");
const BARE_HEADING = new RegExp("^" + HEADING_WORD + "\\.?\\s*\\d*\\s*[:.\\-]?\\s*$", "i");

/**
 * 수강 페이지에서 복사한 강의 목록을 줄 단위로 읽어 강의 이름과 시간을 뽑는다.
 * - 한 줄에 "제목  12:34", "제목 (15분)"처럼 같이 있는 경우
 * - 제목 줄 다음 줄에 "12:34"만 따로 있는 경우
 * 시간을 못 찾은 강의는 fallbackMinutes로 채우고 guessed 표시를 남긴다.
 */
export function parseLectureList(text: string, fallbackMinutes: number): ParseResult {
  const lectures: ParsedLecture[] = [];

  const rows = text.split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
  const isTimeOnly = (l: string) => {
    if (clockOnly.test(l)) return true;
    const k = /\d/.test(l) ? l.match(koreanOnly) : null;
    return !!k && koreanMatch(k) !== null;
  };

  for (let i = 0; i < rows.length; i++) {
    const line = rows[i];

    // 시간만 있는 줄 → 바로 앞 강의에 붙인다 (그 강의에 아직 시간이 없을 때만)
    const only = line.match(clockOnly);
    const onlyKorean = !only && /\d/.test(line) ? line.match(koreanOnly) : null;
    const onlyMinutes = only ? clockMatch(only) : onlyKorean ? koreanMatch(onlyKorean) : null;
    if (onlyMinutes !== null) {
      const prev = lectures[lectures.length - 1];
      if (prev && prev.guessed) {
        prev.minutes = onlyMinutes;
        prev.guessed = false;
      }
      continue;
    }

    const found = findDuration(line);
    const title = cleanTitle(found ? found.rest : line);
    if (!title) continue;

    // 구획 제목은 강의로 세지 않는다. "챕터 1"만 있으면 시간이 붙어 있어도 건너뛰고,
    // "챕터1. 기초"처럼 제목이 붙은 줄은 시간이 없고 다음 줄도 시간이 아닐 때만 건너뛴다
    if (BARE_HEADING.test(title)) continue;
    if (!found && HEADING_PREFIX.test(title) && !(rows[i + 1] && isTimeOnly(rows[i + 1]))) continue;

    lectures.push({
      title,
      minutes: found ? found.minutes : Math.max(1, Math.round(fallbackMinutes)),
      guessed: !found,
    });
  }

  return { lectures, guessedCount: lectures.filter((l) => l.guessed).length };
}
