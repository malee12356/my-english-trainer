import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { combinedChallengeShareText, completedChallenges, isDailyChallengeLimit, remainingChallengeMinutes, challengeShareText, earnsReward, minutesEarnedToday, planChallenge, rewardMinutes } from '../../src/domain/challenge';
import { draftToItem, parseImport } from '../../src/domain/importer';
import { indexProgress } from '../../src/domain/planner';
import { applyReview, deterministicEngine, newProgress, setEngineForTests } from '../../src/domain/scheduler';
import type { Progress, ReviewLog, StudySession } from '../../src/domain/types';

const NOW = new Date('2026-11-27T16:00:00');
beforeAll(() => setEngineForTests(deterministicEngine()));
afterAll(() => setEngineForTests(null));

const items = parseImport(JSON.stringify(Array.from({ length: 30 }, (_, i) => ({ english: `word${i}`, german: `Wort${i}` })))).rows.map((r, i) =>
  draftToItem(r.draft!, `w${i}`, new Date(NOW.getTime() - (100 - i) * 60_000).toISOString()),
);
const reviewed = (id: string, grade: 1 | 2 | 3 | 4, daysAgo: number, skill: Progress['skill'] = 'recall'): Progress => {
  const t = new Date(NOW.getTime() - daysAgo * 86_400_000);
  return applyReview(newProgress(id, skill, t), grade, t, { alreadyAnsweredInSession: false, responseMs: 1000 }).progress;
};
const strong = (id: string): Progress[] => (['comprehension', 'recall'] as const).map((s) => ({ ...reviewed(id, 4, 1, s), state: 2, stability: 60, lastGrade: 4 }));

describe('screen-time challenge', () => {
  it('mixes fresh and least recently practised words, excluding mastered words', () => {
    const progress = indexProgress([
      reviewed('w5', 1, 2), // weak (lapse/again)
      reviewed('w6', 3, 20), // learned, low recall probability
      reviewed('w7', 3, 1), // learned, still fresh
      ...strong('w8'), // mastered → excluded
    ]);
    const tasks = planChallenge(items, progress, NOW, 20);
    expect(tasks).toHaveLength(20);
    const ids = tasks.map((t) => t.itemId);
    expect(ids[0]).toBe('w0');
    expect(ids).toContain('w5');
    expect(ids.indexOf('w6')).toBeLessThan(ids.indexOf('w7'));
    expect(ids).toEqual(expect.arrayContaining(['w0', 'w1']));
    expect(ids).not.toContain('w8');
    expect(tasks.every((t) => t.method === 'writing' && t.skill === 'writing' && t.direction === 'de-en')).toBe(true);
  });

  it('respects the number of words and the speaking answer mode', () => {
    const t = planChallenge(items, indexProgress([]), NOW, 5, 'speaking');
    expect(t).toHaveLength(5);
    expect(t.every((x) => x.method === 'speaking' && x.skill === 'speaking')).toBe(true);
    expect(planChallenge(items.map((i) => ({ ...i, archived: true })), indexProgress([]), NOW)).toHaveLength(0);
  });

  it('introduces the next ten distinct words even with many weak reviews', () => {
    const progress = indexProgress(items.slice(0, 20).map(i => reviewed(i.id, 1, 0, 'writing')));
    const round = planChallenge(items, progress, NOW);
    expect(round.filter(t => t.isNew).map(t => t.itemId)).toEqual(items.slice(20).map(i => i.id));
    expect(new Set(round.map(t => t.itemId)).size).toBe(20);
  });

  it('pauses after five different successful rounds, then allows a later review', () => {
    const logs: ReviewLog[] = Array.from({ length: 5 }, (_, i) => ({
      itemId: 'w0', skill: 'writing', method: 'writing', topic: 'all', grade: 3,
      scheduled: true, correct: true, responseMs: 200, sessionId: String(i),
      ts: new Date(NOW.getTime() - (5-i) * 60_000).toISOString(),
    }));
    expect(planChallenge(items.slice(0, 1), indexProgress([]), NOW, 20, 'writing', logs)).toHaveLength(0);
    expect(planChallenge(items.slice(0, 1), indexProgress([]), new Date(NOW.getTime() + 3 * 86_400_000), 20, 'writing', logs)).toHaveLength(1);
  });

  it('awards only completed blocks of five', () => {
    expect([0, 4, 5, 9, 10, 18, 20].map(rewardMinutes)).toEqual([0, 0, 5, 5, 10, 15, 20]);
  });

  it('only exactly right written answers earn time; recognised speech counts', () => {
    expect([1, 2, 3, 4].map((g) => earnsReward(g as 1, 'writing'))).toEqual([false, false, true, true]);
    expect([1, 2, 3].map((g) => earnsReward(g as 1, 'speaking'))).toEqual([false, true, true]);
  });

  it('sums today’s earned minutes and builds the share text', () => {
    const s = (startedAt: string, rewardMinutes?: number, kind?: 'challenge'): StudySession => ({ id: startedAt, startedAt, activeMs: 0, topic: 'all', method: 'writing', answered: 20, correct: 10, kind, rewardMinutes });
    expect(minutesEarnedToday([s('2026-11-27T10:00:00', 12, 'challenge'), s('2026-11-27T12:00:00', 5, 'challenge'), s('2026-11-26T12:00:00', 9, 'challenge'), s('2026-11-27T13:00:00', 99)], NOW)).toBe(17);
    const text = challengeShareText({ total: 20, correct: 14, minutes: 10, words: [{ id: 'a', english: 'umbrella', german: 'Regenschirm', correct: false }], answer: 'writing', finishedAt: NOW });
    expect(text).toContain('14 von 20 Wörtern richtig geschrieben');
    expect(text).toContain('Verdiente Spielzeit: 10 Minuten');
    expect(text).toContain('✗ umbrella');
  });
});

describe('collected challenge results', () => {
  it('totals by local completion date and includes capped rounds in the report', () => {
    const prev = new Date('2026-11-26T23:59:00');
    const words = [{ id: 'one', english: 'dog', german: 'Hund', correct: true }];
    const round = (id: string, minutes: number, when: Date): StudySession => ({
      id, startedAt: prev.toISOString(), activeMs: 2000, topic: 'all', method: 'writing',
      answered: 5, correct: 5, kind: 'challenge', rewardMinutes: minutes,
      challengeResult: { finishedAt: when.toISOString(), words, correct: 5, total: 5, answer: 'writing' },
    });
    const data = [round('before', 5, prev), round('first', 10, NOW), round('capped', 0, NOW)];
    expect(minutesEarnedToday(data, NOW)).toBe(10);
    expect(remainingChallengeMinutes(10, 10)).toBe(0);
    expect(remainingChallengeMinutes(null, 10)).toBe(Infinity);
    expect(isDailyChallengeLimit(12)).toBe(false);
    const rounds = completedChallenges(data);
    expect(rounds.map(x => x.minutes)).toEqual([10, 0, 5]);
    expect(combinedChallengeShareText(rounds.slice(0, 2))).toContain('Gesamt: 10 Minuten · 2 Challenges');
  });
});
