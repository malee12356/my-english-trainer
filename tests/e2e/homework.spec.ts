import { expect, test } from '@playwright/test';
import { importPasted } from './helpers';

const BOOK = [
  { english: 'pencil', german: 'Bleistift', unit: 'Unit 1', page: 196 },
  { english: 'ruler', german: 'Lineal', page: 197 },
  { english: 'rubber', german: 'Radiergummi', page: 198 },
  { english: 'dog', german: 'Hund', unit: 'Unit 2', page: 199 },
  { english: 'cat', german: 'Katze', page: 200 },
];
const DE_EN: Record<string, string> = Object.fromEntries(BOOK.map((b) => [b.german, b.english]));

test('import a school book list with units/pages and practise one unit as homework', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pet.skipStarter', '1');
    localStorage.setItem('pet.profile', 'kid');
  });
  await page.goto('/');
  await importPasted(page, JSON.stringify(BOOK));
  await expect(page.getByText('5 neu')).toBeVisible();
  await page.getByRole('button', { name: 'Import bestätigen (5)' }).click();
  await expect(page.getByRole('heading', { name: 'Vokabeln' })).toBeVisible();
  // page 197/198 had no heading → Unit 1
  await page.getByRole('searchbox', { name: 'Suchen' }).fill('ruler');
  await expect(page.locator('.list-item').first()).toContainText('Unit 1');
  await expect(page.locator('.list-item').first()).toContainText('S. 197');

  await page.goto('/#/home');
  await page.getByRole('button', { name: /Hausaufgabe üben/ }).click();
  await page.getByRole('button', { name: /^Unit 1/ }).click();
  await expect(page.locator('.banner[role=status]')).toContainText('Unit 1: 3 Wörter');
  // page range instead of unit
  await page.getByLabel('von Seite').fill('198');
  await page.getByLabel('bis Seite').fill('200');
  await expect(page.locator('.banner[role=status]')).toContainText('S. 198–200: 3 Wörter');
  await page.getByRole('button', { name: /^Unit 1/ }).click();
  await page.getByRole('button', { name: /Alle Wörter schreiben/ }).click();

  const seen: string[] = [];
  for (let i = 0; i < 3; i++) {
    await expect(page.getByText(`${i + 1}/3`)).toBeVisible();
    await expect(page.getByLabel('Englische Antwort')).toBeVisible();
    let shown = '';
    for (const g of Object.keys(DE_EN)) if (await page.getByText(g, { exact: true }).isVisible()) shown = g;
    expect(['Bleistift', 'Lineal', 'Radiergummi']).toContain(shown);
    seen.push(shown);
    await page.getByLabel('Englische Antwort').fill(DE_EN[shown]);
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await page.getByRole('button', { name: 'Weiter' }).click();
  }
  expect(seen.sort()).toEqual(['Bleistift', 'Lineal', 'Radiergummi']);
  await expect(page.getByRole('img', { name: /von 3 Sternen/ })).toBeVisible();
});

test('without units/pages the homework screen explains how to get them', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pet.profile', 'kid'));
  await page.goto('/#/homework');
  await expect(page.getByText('Noch keine Units oder Seiten gespeichert')).toBeVisible();
  await page.getByRole('link', { name: /Zum ChatGPT-Prompt/ }).click();
  await expect(page.getByRole('button', { name: /Nur aus meinen Fotos/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('pre.prompt')).toContainText('Use ONLY the entries that are visible on the photo(s)');
});

test('wrongly imported words without unit can be found and deleted at once', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pet.skipStarter', '1');
    localStorage.setItem('pet.profile', 'kid');
  });
  await page.goto('/');
  await importPasted(page, JSON.stringify([...BOOK.slice(0, 2), { english: 'stakeholder', german: 'Interessengruppe' }, { english: 'deadline', german: 'Frist' }]));
  await page.getByRole('button', { name: 'Import bestätigen (4)' }).click();
  await expect(page.getByRole('heading', { name: 'Vokabeln' })).toBeVisible();
  await page.goto('/#/vocab?unit=__none__');
  await expect(page.getByText('stakeholder')).toBeVisible();
  await expect(page.getByText('deadline')).toBeVisible();
  await expect(page.getByText('pencil')).toHaveCount(0);
  await page.getByRole('button', { name: 'Auswählen' }).click();
  await page.locator('.btn.small', { hasText: /^Alle$/ }).click();
  await page.getByRole('button', { name: 'Löschen (2)' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Endgültig löschen' }).click();
  await expect(page.getByText('Keine Treffer')).toBeVisible();
  await page.goto('/#/vocab');
  await page.reload();
  await expect(page.getByText('pencil')).toBeVisible();
  await expect(page.getByText('ruler')).toBeVisible();
  await expect(page.getByText('stakeholder')).toHaveCount(0);
});

test('saved pages constrain the usual challenge after reload, and can be changed to a unit or cleared', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pet.skipStarter', '1');
    localStorage.setItem('pet.profile', 'kid');
  });
  await importPasted(page, JSON.stringify([
    ...BOOK,
    { english: 'window', german: 'Fenster', unit: 'Unit 3', page: 203 },
    { english: 'door', german: 'Tür', unit: 'Unit 3', page: 204 },
    { english: 'deadline', german: 'Frist' },
  ]));
  await page.getByRole('button', { name: 'Import bestätigen (8)' }).click();
  await expect(page.getByRole("heading", { name: "Vokabeln" })).toBeVisible();
  await page.goto('/#/settings');
  await page.getByLabel('Von Seite', { exact: true }).fill('203');
  await page.getByLabel('Bis Seite (optional)').fill('204');
  await page.getByRole('button', { name: 'Hausaufgabe speichern' }).click();
  await expect(page.getByText('Aktiv: S. 203–204', { exact: false })).toBeVisible();

  await page.goto('/#/home');
  await page.reload();
  await page.getByRole('button', { name: /Spielzeit verdienen.*203–204/ }).click();
  await expect(page.getByText('Aktuelle Hausaufgabe: S. 203–204')).toBeVisible();
  await expect(page.getByText(/2 neue Wörter und 0 Wiederholungen/)).toBeVisible();
  await page.getByRole('button', { name: /Mit Schreiben starten/ }).click();
  const assignedWords: string[] = [];
  for (let index = 0; index < 2; index++) {
    await expect(page.getByText(`${index + 1}/2`)).toBeVisible();
    const word = await page.getByText('Fenster', { exact: true }).isVisible() ? 'Fenster' : 'Tür';
    await expect(page.getByText(word, { exact: true })).toBeVisible();
    assignedWords.push(word);
    await page.getByLabel('Englische Antwort').fill(word === 'Fenster' ? 'window' : 'door');
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await page.getByRole('button', { name: 'Weiter' }).click();
  }

  expect(assignedWords.sort()).toEqual(['Fenster', 'Tür']);
  await page.goto('/#/settings');
  await page.getByLabel('Aufgabe festlegen nach').selectOption('unit');
  await page.getByLabel('Unit für die Hausaufgabe').selectOption('Unit 1');
  await page.getByRole('button', { name: 'Hausaufgabe speichern' }).click();
  await expect(page.getByText('Aktiv: Unit 1', { exact: false })).toBeVisible();
  await page.goto('/#/challenge');
  await expect(page.getByText(/3 neue Wörter und 0 Wiederholungen/)).toBeVisible();
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Hausaufgabe entfernen' }).click();
  await expect(page.getByText('Keine Aufgabe festgelegt.', { exact: false })).toBeVisible();
  await page.goto('/#/challenge');
  await expect(page.getByText(/Aktuelle Hausaufgabe:/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Mit Schreiben starten/ })).toBeVisible();
});

test('pupil can assemble a vocabulary test and gets feedback only at the end', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pet.skipStarter', '1');
    localStorage.setItem('pet.profile', 'kid');
  });
  await importPasted(page, JSON.stringify([
    { english: 'umbrella', german: 'Regenschirm', unit: 'Unit 4', page: 203, example_en: 'Take an umbrella today.' },
    { english: 'wet', german: 'nass', unit: 'Unit 4', page: 204 },
  ]));
  await page.getByRole('button', { name: 'Import bestätigen (2)' }).click();
  await expect(page.getByRole('heading', { name: 'Vokabeln' })).toBeVisible();
  await page.goto('/#/vocab-test');
  await page.getByRole('button', { name: 'Eigene Auswahl' }).click();
  await page.getByLabel('Vokabeln suchen').fill('Regenschirm');
  await page.getByRole('checkbox', { name: /umbrella/i }).check();
  await expect(page.getByText('1 von 1 Wörtern im Test', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Vokabeltest starten' }).click();
  await expect(page.getByText('Take an _____ today.')).toBeVisible();
  await expect(page.getByText('Testergebnis', { exact: false })).toHaveCount(0);
  await page.getByLabel('Fehlendes Wort auf Englisch').fill('umbrella');
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByRole('heading', { name: 'Testergebnis: 1 / 1' })).toBeVisible();
  await expect(page.getByText('umbrella', { exact: true })).toBeVisible();
});
