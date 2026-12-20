import { expect, test, type Page } from '@playwright/test';
import { presetProfile } from './helpers';

async function createSetupMessage(page: Page, pin: string, words = '20') {
  await page.goto('/#/settings');
  await page.getByRole('button', { name: /Schüler-App für mein Kind einrichten/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Schüler-App einrichten' });
  await sheet.getByRole('button', { name: 'Klasse 7–8' }).click();
  await sheet.getByLabel('Wörter pro Challenge').selectOption(words);
  await sheet.getByLabel('Eltern-PIN (4–8 Ziffern)').fill(pin);
  await sheet.getByLabel('PIN wiederholen').fill(pin);
  await sheet.getByRole('button', { name: 'Einrichtungs-Nachricht erzeugen' }).click();
  const msg = await sheet.getByLabel('Einrichtungs-Nachricht').innerText();
  expect(msg).toContain('PET1-');
  expect(msg).not.toContain(pin);
  await expect(sheet.getByRole('link', { name: /Per WhatsApp senden/ })).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  return msg;
}

async function pasteCode(page: Page, msg: string) {
  const sheet = page.getByRole('dialog', { name: 'Einrichtungscode einfügen' });
  await sheet.getByLabel('Nachricht mit Einrichtungscode').fill(msg);
  await expect(sheet.getByText(/Schüler · Klasse 7–8/)).toBeVisible();
  return sheet;
}

test('parent creates a setup message; the pupil app applies it and is locked', async ({ page, browser }) => {
  // parent's phone
  await presetProfile(page, 'adult');
  await page.goto('/');
  const msg = await createSetupMessage(page, '2468', '25');

  // pupil's phone: first start → paste setup code
  const kidCtx = await browser.newContext();
  const kid = await kidCtx.newPage();
  await kid.goto('/');
  await kid.getByRole('button', { name: /Einrichtungscode von den Eltern einfügen/ }).click();
  const sheet = await pasteCode(kid, msg);
  await sheet.getByRole('button', { name: 'Einrichtung übernehmen' }).click();
  await expect(kid.getByRole('button', { name: "🚀 Los geht's!" })).toBeVisible();
  await kid.getByRole('button', { name: /Spielzeit verdienen/ }).click();
  await expect(kid.getByText(/Bis zu 25 Minuten Spielzeit/)).toBeVisible();

  // settings are locked: no profile switch, no pack removal, no restore
  await kid.goto('/#/settings');
  await expect(kid.getByText('Von den Eltern eingestellt')).toBeVisible();
  await expect(kid.getByRole('group', { name: 'Profil' })).toHaveCount(0);
  await expect(kid.getByRole('button', { name: /Standardvokabeln entfernen/ })).toHaveCount(0);
  await kid.goto('/#/backup');
  await expect(kid.getByText('Wiederherstellen ist durch die Eltern-PIN geschützt.')).toBeVisible();

  // wrong PIN, then the right one unlocks
  await kid.goto('/#/settings');
  await kid.getByRole('button', { name: /Elternbereich entsperren/ }).click();
  const unlock = kid.getByRole('dialog', { name: 'Elternbereich entsperren' });
  await unlock.getByLabel('Eltern-PIN').fill('1111');
  await unlock.getByRole('button', { name: 'Entsperren' }).click();
  await expect(unlock.getByRole('alert')).toHaveText('Falsche PIN.');
  await unlock.getByLabel('Eltern-PIN').fill('2468');
  await unlock.getByRole('button', { name: 'Entsperren' }).click();
  await expect(kid.getByRole('group', { name: 'Profil' })).toBeVisible();
  await kid.getByRole('button', { name: 'Jetzt sperren' }).click();
  await expect(kid.getByRole('group', { name: 'Profil' })).toHaveCount(0);
  await kidCtx.close();
});

test('new rules with the same PIN are accepted without PIN; a different PIN needs the old one', async ({ page, browser }) => {
  await presetProfile(page, 'adult');
  await page.goto('/');
  const first = await createSetupMessage(page, '2468', '20');
  const samePin = await createSetupMessage(page, '2468', '25');
  const otherPin = await createSetupMessage(page, '9999', '15');

  const kidCtx = await browser.newContext();
  const kid = await kidCtx.newPage();
  await kid.goto('/');
  await kid.getByRole('button', { name: /Einrichtungscode von den Eltern einfügen/ }).click();
  await (await pasteCode(kid, first)).getByRole('button', { name: 'Einrichtung übernehmen' }).click();
  await expect(kid.getByRole('button', { name: "🚀 Los geht's!" })).toBeVisible();

  await kid.goto('/#/settings');
  await kid.getByRole('button', { name: /Einrichtungscode einfügen/ }).click();
  await (await pasteCode(kid, samePin)).getByRole('button', { name: 'Einrichtung übernehmen' }).click();
  await expect(kid.getByText(/25 Wörter · 5 richtige = 5 Min\./)).toBeVisible();

  await kid.goto('/#/settings');
  await kid.getByRole('button', { name: /Einrichtungscode einfügen/ }).click();
  const s = await pasteCode(kid, otherPin);
  await expect(s.getByText(/andere PIN/)).toBeVisible();
  await s.getByRole('button', { name: 'Mit bisheriger PIN entsperren' }).click();
  const unlock = kid.getByRole('dialog', { name: 'Elternbereich entsperren' });
  await unlock.getByLabel('Eltern-PIN').fill('2468');
  await unlock.getByRole('button', { name: 'Entsperren' }).click();
  await expect(kid.getByText('Einrichtung übernommen 🎉')).toBeVisible();
  await kid.goto('/#/settings');
  await expect(kid.getByLabel('Wörter pro Challenge')).toHaveValue('15');
  await kidCtx.close();
});

test('setup made in the pupil profile on this phone can be sent via WhatsApp directly', async ({ page, browser }) => {
  await presetProfile(page, 'kid');
  await page.goto('/#/settings');
  await page.getByRole('group', { name: 'Klassenstufe' }).getByRole('button', { name: 'Klasse 7–8' }).click();
  await page.getByLabel('Wörter pro Challenge').selectOption('25');
  await page.getByRole('button', { name: /Eltern-PIN festlegen/ }).click();
  const pin = page.getByRole('dialog', { name: 'Eltern-PIN festlegen' });
  await pin.getByLabel('Neue PIN (4–8 Ziffern)').fill('2468');
  await pin.getByLabel('PIN wiederholen').fill('2468');
  await pin.getByRole('button', { name: 'PIN speichern' }).click();
  // still unlocked right after setting the PIN → send button visible
  await page.getByRole('button', { name: /Diese Einrichtung per WhatsApp senden/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Einrichtung per WhatsApp senden' });
  const wa = sheet.getByRole('link', { name: /Per WhatsApp senden/ });
  await expect(wa).toBeInViewport();
  await expect(wa).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=.*PET1-/);
  const msg = await sheet.getByLabel('Einrichtungs-Nachricht').innerText();
  expect(msg).not.toContain('2468');

  const kidCtx = await browser.newContext();
  const kid = await kidCtx.newPage();
  await kid.goto('/');
  await kid.getByRole('button', { name: /Einrichtungscode von den Eltern einfügen/ }).click();
  await pasteCode(kid, msg);
  await kid.getByRole('dialog', { name: 'Einrichtungscode einfügen' }).getByRole('button', { name: 'Einrichtung übernehmen' }).click();
  await expect(kid.getByRole('button', { name: "🚀 Los geht's!" })).toBeVisible();
  await kid.goto('/#/settings');
  await expect(kid.getByText(/Klasse 7–8 · 25 Wörter · 5 richtige = 5 Min\./)).toBeVisible();
  await kidCtx.close();
});
