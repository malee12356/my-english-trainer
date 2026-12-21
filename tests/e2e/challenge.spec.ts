import { expect, test } from '@playwright/test';
import { importPasted } from './helpers';

const WORDS: Record<string, string> = { Hund: 'dog', Katze: 'cat', Pferd: 'horse', Fisch: 'fish', Vogel: 'bird', Maus: 'mouse', 'Welche Klubs/Witze/...?': 'Which clubs/jokes/...?' };

test('three challenges: enforce the daily cap and share one report after reload', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pet.skipStarter', '1');
    localStorage.setItem('pet.profile', 'kid');
    const w = window as unknown as { __shared: unknown[] };
    w.__shared = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (d: ShareData) => { w.__shared.push({ text: d.text, files: (d.files ?? []).map((f) => f.name) }); } });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
  });
  await page.goto('/');
  await importPasted(page, JSON.stringify(Object.entries(WORDS).map(([german, english]) => ({ english, german, category: 'Family & Animals' }))));
  await page.getByRole('button', { name: 'Import bestätigen (7)' }).click();
  await expect(page.getByRole('heading', { name: 'Vokabeln' })).toBeVisible();

  await page.goto('/#/settings');
  await page.getByLabel('Maximale Spielzeit pro Tag (Minuten)').fill('10');
  await page.getByRole('button', { name: 'Tageslimit speichern' }).click();
  await expect(page.getByText('Tageslimit gespeichert.')).toBeVisible();

  for (let round = 0; round < 3; round++) {
    await page.goto('/#/challenge');
    await expect(page.getByText('Tageslimit: 10 Minuten')).toBeVisible();
    if (round === 2) await expect(page.getByText(/Tageslimit erreicht, du kannst weiterüben/)).toBeVisible();
    await page.getByRole('button', { name: /Mit Schreiben starten/ }).click();
    for (let i = 0; i < 7; i++) {
      await expect(page.getByText(`${i + 1}/7`)).toBeVisible();
      let shown = '';
      for (const g of Object.keys(WORDS)) if (await page.getByText(g, { exact: true }).isVisible()) shown = g;
      expect(shown).not.toBe('');
      await expect(page.getByRole('button', { name: 'Hinweis zeigen' })).toHaveCount(0);
      const answer = shown === 'Pferd' ? 'hors' : shown.startsWith('Welche') ? 'which clubs jokes' : WORDS[shown];
      await page.getByLabel('Englische Antwort').fill(answer);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.getByRole('button', { name: 'War doch richtig' })).toHaveCount(0);
      await page.getByRole('button', { name: 'Weiter' }).click();
    }
    await expect(page.getByLabel('Ergebnis')).toContainText(round === 2 ? '0 min' : '5 min');
    await expect(page.getByText('6 von 7 Wörtern richtig')).toBeVisible();
    const words = page.getByRole('region', { name: 'Alle abgefragten Wörter' });
    await expect(words.locator('s')).toHaveText('horse');
    await expect(words.getByRole('listitem')).toHaveCount(7);
    await page.getByRole('button', { name: 'Fertig' }).click();
  }

  await page.reload();
  await page.goto('/#/challenge');
  await page.getByRole('button', { name: 'Spielzeitübersicht' }).click();
  await expect(page.getByLabel('Gesamtergebnis')).toContainText('10 Minuten gesamt');
  await expect(page.getByLabel('Gesamtergebnis')).toContainText('3 abgeschlossene Runden');
  const wa = await page.getByRole('link', { name: /Per WhatsApp senden/ }).getAttribute('href');
  expect(decodeURIComponent(wa ?? '')).toContain('Gesamt: 10 Minuten · 3 Challenges');
  await page.getByRole('button', { name: /Übersicht teilen/ }).click();
  await expect(page.getByText('Geteilt ✓')).toBeVisible();
  const shared = await page.evaluate(() => (window as unknown as { __shared: { text: string; files: string[] }[] }).__shared);
  expect(shared).toHaveLength(1);
  expect(shared[0].text.match(/6\/7 richtig/g)).toHaveLength(3);
  expect(shared[0].text).toContain('✗ horse');
  expect(shared[0].text).toContain('✓ Which clubs/jokes/...?');
  expect(shared[0].files).toEqual(['english-trainer-spielzeit.png']);
  await expect(page.getByLabel('Gesamtergebnis')).toContainText('10 Minuten gesamt');
});
