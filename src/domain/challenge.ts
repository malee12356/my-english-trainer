/** Local screen-time challenge planning and results. */
import { itemStatus, weakness, type ProgressIndex } from './planner';
import { retrievability } from './scheduler';
import type { Grade, Item, Progress, ReviewLog, StudySession, Task } from './types';
import { dayKey } from './stats';

export type ChallengeAnswer = 'writing' | 'speaking';

export const DEFAULT_CHALLENGE_WORDS = 20;
export const DEFAULT_MINUTES_PER_WORD = 1;

export function rewardMinutes(correct: number): number {
  return Math.floor(Math.max(0, correct) / 5) * 5;
}

export function planChallenge(items: Item[], progress: ProgressIndex, now: Date, n = DEFAULT_CHALLENGE_WORDS, answer: ChallengeAnswer = 'writing', logs: ReviewLog[] = []): Task[] {
  const cutoff = now.getTime() - 2 * 86_400_000;
  const recent = new Map<string, { last: string; streak: number; stopped: boolean; sessions: Set<string> }>();
  for (const log of [...logs].sort((a, b) => b.ts.localeCompare(a.ts) || (b.id ?? 0) - (a.id ?? 0))) {
    if (log.skill !== 'writing' && log.skill !== 'speaking') continue;
    const state = recent.get(log.itemId) ?? { last: log.ts, streak: 0, stopped: false, sessions: new Set<string>() };
    recent.set(log.itemId, state);
    if (state.stopped || state.sessions.has(log.sessionId)) continue;
    state.sessions.add(log.sessionId);
    if (!earnsReward(log.grade, log.skill)) state.stopped = true;
    else state.streak++;
  }
  const picked = items.filter((item) => !item.archived).flatMap((item) => {
    const prog = progress.get(item.id);
    const learned = (Object.values(prog ?? {}) as (Progress | undefined)[]).filter((p): p is Progress => !!p && p.answered > 0);
    const history = recent.get(item.id);
    if (itemStatus(item, prog, now).status === 'mastered' || (history && history.streak >= 5 && Date.parse(history.last) > cutoff)) return [];
    return [{
      item,
      fresh: !history && !learned.length,
      last: history?.last ?? learned.map(p => p.last_review ?? '').sort().at(-1) ?? '',
      weak: weakness(item, prog).score,
      recall: learned.length ? Math.min(...learned.map(p => retrievability(p, now))) : 1,
    }];
  });
  const limit = Math.max(1, n);
  const fresh = picked.filter(p => p.fresh).sort((a, b) =>
    (a.item.page ?? Infinity) - (b.item.page ?? Infinity) ||
    a.item.created_at.localeCompare(b.item.created_at) || a.item.id.localeCompare(b.item.id));
  const repeats = picked.filter(p => !p.fresh).sort((a, b) =>
    a.last.localeCompare(b.last) || b.weak - a.weak || a.recall - b.recall || a.item.id.localeCompare(b.item.id));
  const newCount = Math.min(fresh.length, Math.max(Math.ceil(limit / 2), limit - repeats.length));
  const newWords = fresh.slice(0, newCount);
  const oldWords = repeats.slice(0, limit - newCount);
  const round = newWords.flatMap((word, i) => oldWords[i] ? [word, oldWords[i]] : [word]).concat(oldWords.slice(newWords.length));
  return round.map(({ item, fresh: isNew }) => ({
    itemId: item.id,
    method: answer,
    skill: answer === 'speaking' ? 'speaking' : 'writing',
    direction: 'de-en',
    practice: false,
    isNew,
  }));
}

/** Does an answer earn screen time? Writing: exactly right. Speaking: recognised (also after a retry). */
export function earnsReward(grade: Grade, answer: ChallengeAnswer): boolean {
  return answer === 'writing' ? grade >= 3 : grade >= 2;
}

export interface ChallengeResult {
  total: number;
  correct: number;
  minutes: number;
  words: { id: string; english: string; german: string; correct: boolean }[];
  answer: ChallengeAnswer;
  finishedAt: Date;
}

export function challengeShareText(r: ChallengeResult, lang: 'de' | 'en' = 'de'): string {
  const date = r.finishedAt.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  const list = r.words.map(w => `${w.correct ? "✓" : "✗"} ${w.english} · ${w.german}`).join("\n");
  const detail = list ? `\n\n${list}` : "";
  if (lang === 'en') {
    return `🤖 English challenge done!\n✅ ${r.correct} of ${r.total} words ${r.answer === 'writing' ? 'written' : 'spoken'} correctly\n🎮 Screen time earned: ${r.minutes} minutes\n📅 ${date}${detail}`;
  }
  return `🤖 English-Challenge geschafft!\n✅ ${r.correct} von ${r.total} Wörtern richtig ${r.answer === 'writing' ? 'geschrieben' : 'gesprochen'}\n🎮 Verdiente Spielzeit: ${r.minutes} Minuten\n📅 ${date}${detail}`;
}

/** Minutes of screen time earned today (all challenges). */
export function minutesEarnedToday(sessions: StudySession[], now = new Date()): number {
  const today = dayKey(now);
  return sessions.filter((s) => s.kind === 'challenge' && dayKey(s.challengeResult?.finishedAt ?? s.endedAt ?? s.startedAt) === today).reduce((a, s) => a + (s.rewardMinutes ?? 0), 0);
}

/** Limits use whole five-minute blocks, just like challenge rewards. */
export function isDailyChallengeLimit(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 1440 && value % 5 === 0);
}

export function remainingChallengeMinutes(limit: number | null | undefined, earned: number): number {
  return limit == null || !isDailyChallengeLimit(limit) ? Number.POSITIVE_INFINITY : Math.max(0, 5 * Math.floor((limit - earned) / 5));
}

export function completedChallenges(sessions: StudySession[]): ChallengeResult[] {
  return sessions.flatMap((s): ChallengeResult[] => {
    if (s.kind !== 'challenge') return [];
    if (s.challengeResult) return [{ ...s.challengeResult, finishedAt: new Date(s.challengeResult.finishedAt), minutes: s.rewardMinutes ?? 0 }];
    if (!s.rewardMinutes) return []; // Old zero-reward rounds were indistinguishable from abandoned sessions.
    return [{ total: s.answered, correct: s.correct, minutes: s.rewardMinutes,
      answer: s.method === 'speaking' ? 'speaking' : 'writing', words: [], finishedAt: new Date(s.endedAt ?? s.startedAt) }];
  }).filter(r => Number.isFinite(r.finishedAt.getTime())).sort((a, b) => b.finishedAt.getTime() - a.finishedAt.getTime());
}

export function combinedChallengeShareText(rounds: ChallengeResult[], locale: 'de' | 'en' = 'de'): string {
  const de = locale === 'de';
  const date = (d: Date) => d.toLocaleString(de ? 'de-DE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  const sum = rounds.reduce((n, r) => n + r.minutes, 0);
  return [
    de ? '🎮 English-Trainer · Spielzeitübersicht' : '🎮 English Trainer · Screen time summary',
    de ? `Gesamt: ${sum} Minuten · ${rounds.length} Challenges` : `Total: ${sum} minutes · ${rounds.length} challenges`,
    ...rounds.map(r => [`${date(r.finishedAt)} · ${r.correct}/${r.total} ${de ? 'richtig' : 'correct'} · ${r.minutes} min`,
      r.words.map(w => `${w.correct ? '✓' : '✗'} ${w.english}`).join(', ')].filter(Boolean).join('\n')),
  ].join('\n\n');
}
