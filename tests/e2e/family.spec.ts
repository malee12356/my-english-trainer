import { expect, test } from '@playwright/test';

test('parents make one package and a fresh Kids device previews it before applying', async ({ browser, page }) => {
  await page.goto('/#/parents');
  await expect(page.getByRole('heading', { name: 'My English Trainer', exact: true })).toBeVisible();
  await page.getByText('Vokabeln aus Buchfotos erstellen').click();
  await expect(page.getByLabel('Foto-Prompt', { exact: true })).toHaveValue(/Use ONLY the entries that are visible/i);
  await page.getByLabel('Eltern-PIN', { exact: true }).fill('4267');
  await page.getByLabel('PIN wiederholen').fill('4267');
  await page.getByLabel('Oder JSON / CSV einfügen').fill(JSON.stringify([{ english: 'umbrella', german: 'Regenschirm', page: 203 }]));
  await expect(page.getByText('1 Wörter für das Paket erkannt.')).toBeVisible();
  await page.getByRole('button', { name: 'Elternpaket erstellen' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Elternpaket teilen oder speichern' }).click(),
  ]);
  const path = await download.path();
  expect(path).toBeTruthy();

  const child = await browser.newContext();
  try {
    await child.addInitScript(() => localStorage.setItem('pet.skipStarter','1'));
    const kid = await child.newPage();
    await kid.goto(new URL('/#/kids', page.url()).href);
    await expect(kid.getByRole('heading', { name: 'My English Trainer Kids' })).toBeVisible();
    await expect(kid.getByAltText('QR-Code zur Elternseite')).toHaveAttribute('src', /^data:image\/png/);
    await kid.getByLabel('Elternpaket-Datei auswählen').setInputFiles({ name: 'Elternpaket.json', mimeType: 'application/json', buffer: await import('node:fs/promises').then(fs => fs.readFile(path!)) });
    await expect(kid.getByRole('region', { name: 'Paketvorschau' })).toContainText('1 neue Wörter');
    await expect(kid.getByText('umbrella · Regenschirm')).toBeVisible();
    await kid.getByRole('button', { name: 'Übernehmen', exact: true }).click();
    await expect(kid.getByRole('button', { name: /Spielzeit verdienen/ })).toBeVisible();
    await kid.goto(new URL('/#/vocab', page.url()).href);
    await expect(kid.getByText('umbrella', { exact: true })).toBeVisible();
    await kid.goto(new URL('/#/kids', page.url()).href);
    await kid.getByLabel('Elternpaket-Datei auswählen').setInputFiles({ name: 'Elternpaket.json', mimeType: 'application/json', buffer: await import('node:fs/promises').then(fs => fs.readFile(path!)) });
    await expect(kid.getByRole('region', { name: 'Paketvorschau' })).toContainText('0 neue Wörter');
  } finally { await child.close(); }
});
