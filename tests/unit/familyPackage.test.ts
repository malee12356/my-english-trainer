import { beforeEach, describe, expect, it } from 'vitest';
import { TrainerDB, setDbForTests } from '../../src/db/db';
import { addItem, applyFamilyPackage, ensureSetup, loadSnapshot, recordAnswer, saveSettings, startSession } from '../../src/db/repo';
import { FAMILY_SCHEMA, planFamilyVocab, previewVocab, readFamilyPackage, writeFamilyPackage, type FamilyPackage } from '../../src/domain/familyPackage';

const oldLock = 'a'.repeat(43);
const newLock = 'b'.repeat(43);
const pkg: FamilyPackage = {
  setup: { v: 1, profile: 'kid', grade: '5-6', words: 20, minutesPerWord: 1, lock: { v: 1, hash: oldLock } },
  vocab: JSON.stringify([{ english: 'rain', german: 'Regen' }, { english: 'umbrella', german: 'Regenschirm', page: 203 }]),
  assignment: { pageFrom: 203, pageTo: 206 },
};
let n = 0;
beforeEach(async () => { setDbForTests(new TrainerDB(`family-${++n}`)); await ensureSetup(); });

describe('local parent package', () => {
  it('round-trips an optional word list and homework range without the PIN', () => {
    const file = writeFamilyPackage(pkg);
    expect(JSON.parse(file).schema).toBe(FAMILY_SCHEMA);
    expect(readFamilyPackage(file)).toEqual(pkg);
    expect(previewVocab(pkg.vocab)).toBe(2);
    expect(previewVocab('english,german\nwet,nass')).toBe(1);
    expect(readFamilyPackage(writeFamilyPackage({ setup: pkg.setup })).vocab).toBeUndefined();
  });

  it('rejects invalid formats, unknown versions and invalid ranges', () => {
    expect(() => readFamilyPackage(pkg.vocab!)).toThrow();
    expect(() => readFamilyPackage(writeFamilyPackage(pkg).replace('"version":1', '"version":3'))).toThrow();
    expect(() => writeFamilyPackage({ ...pkg, vocab: '[{"english":"rain"}]' })).toThrow();
    expect(() => writeFamilyPackage({ ...pkg, assignment: { pageFrom: 206, pageTo: 203 } })).toThrow();
  });

  it('previews without a write, adds only new words, and never resets learned words on repeat import', async () => {
    const rain = await addItem({ english: 'rain', german: 'Regenwetter', favorite: true });
    const session = await startSession('all', 'writing');
    await recordAnswer({ task: { itemId: rain.id, method: 'writing', skill: 'writing', direction: 'de-en', practice: false, isNew: true }, grade: 4, responseMs: 200, session, alreadyAnsweredInSession: false });
    const before = await loadSnapshot();
    expect(planFamilyVocab(pkg.vocab, before.items, before.categories)?.counts.new).toBe(1);
    expect((await loadSnapshot()).items).toHaveLength(1);
    expect(await applyFamilyPackage(pkg, undefined, false)).toBe(1);
    expect(await applyFamilyPackage(pkg, oldLock, false)).toBe(0);
    const after = await loadSnapshot();
    expect(after.items).toHaveLength(2);
    expect(after.items.find(i => i.id === rain.id)).toEqual(rain);
    expect(after.progress).toEqual(before.progress);
    expect(after.logs).toEqual(before.logs);
    expect(after.settings).toMatchObject({ profile: 'kid', activeHomework: pkg.assignment, parentLock: pkg.setup.lock });
  });

  it('rejects a stale lock and a changed PIN before writing words or settings', async () => {
    await saveSettings({ parentLock: { v: 1, hash: oldLock } });
    const update = { ...pkg, setup: { ...pkg.setup, lock: { v: 1 as const, hash: newLock } } };
    await expect(applyFamilyPackage(update, oldLock, false)).rejects.toThrow('parent-lock');
    await expect(applyFamilyPackage(update, undefined, true)).rejects.toThrow('parent-lock');
    expect((await loadSnapshot()).items).toHaveLength(0);
    expect((await loadSnapshot()).settings.parentLock?.hash).toBe(oldLock);
    expect(await applyFamilyPackage(update, oldLock, true)).toBe(2);
  });
});

it('transfers a daily reward cap without replacing it when an older package omits it', async () => {
  const withCap = { ...pkg, setup: { ...pkg.setup, dailyChallengeLimit: 25 } };
  const withoutVocab = { setup: pkg.setup };
  const unlimited = { setup: { ...pkg.setup, dailyChallengeLimit: null } };
  await applyFamilyPackage(readFamilyPackage(writeFamilyPackage(withCap)), undefined, false);
  expect((await loadSnapshot()).settings.dailyChallengeLimit).toBe(25);
  await applyFamilyPackage(readFamilyPackage(writeFamilyPackage(withoutVocab)), oldLock, false);
  expect((await loadSnapshot()).settings.dailyChallengeLimit).toBe(25);
  await applyFamilyPackage(readFamilyPackage(writeFamilyPackage(unlimited)), oldLock, false);
  expect((await loadSnapshot()).settings.dailyChallengeLimit).toBeNull();
  expect(() => writeFamilyPackage({ setup: { ...pkg.setup, dailyChallengeLimit: 26 } })).toThrow();
});
