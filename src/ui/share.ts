/**
 * Sharing a challenge result (e.g. to a parent via WhatsApp).
 * - iPhone: native share sheet (WhatsApp, Messages …) with an image card + text.
 * - Fallback: WhatsApp link with the text.
 */
import type { ChallengeResult } from '../domain/challenge';
import { challengeShareText } from '../domain/challenge';

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Render a small result card as PNG (no external assets, canvas only). */
export async function resultImage(r: ChallengeResult): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1080;
  const rows = Math.ceil(r.words.length / 2);
  c.height = 380 + rows * 76 + 42;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createLinearGradient(0, 0, 1080, 330);
  grad.addColorStop(0, '#6326bd');
  grad.addColorStop(1, '#a71957');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, 320);
  const font = (size: number, weight = 750) => `${weight} ${size}px -apple-system, "Segoe UI", sans-serif`;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.font = font(47);
  g.fillText('English-Challenge', 540, 72);
  g.font = font(100);
  g.fillText(`${r.minutes} min`, 540, 177);
  g.font = font(39);
  g.fillText(`${r.correct} von ${r.total} Wörtern richtig`, 540, 241);
  g.font = font(30, 500);
  g.fillText(r.finishedAt.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }), 540, 289);
  g.textAlign = 'left';
  g.fillStyle = '#171126';
  g.font = font(35);
  g.fillText('Abgefragte Wörter', 44, 368);
  r.words.forEach((word, i) => {
    const x = 44 + (i % 2) * 506;
    const y = 425 + Math.floor(i / 2) * 76;
    g.font = font(34);
    g.fillStyle = word.correct ? '#087738' : '#9d2243';
    g.fillText(word.correct ? '✓' : '✗', x, y);
    const clean = word.english.replace(/\s+/g, ' ');
    const width = g.measureText(clean).width;
    g.fillStyle = '#171126';
    g.fillText(clean, x + 47, y, 432);
    if (!word.correct) g.fillRect(x + 46, y - 11, Math.min(433, width), 2);
  });
  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
}

export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported';

export async function shareResult(r: ChallengeResult, prepared?: Blob | null): Promise<ShareOutcome> {
  const text = challengeShareText(r);
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (!navigator.share) return 'unsupported';
  try {
    const blob = prepared ?? null;
    const file = blob && typeof File !== 'undefined' ? new File([blob], 'english-challenge.png', { type: 'image/png' }) : null;
    if (file && nav.canShare?.({ files: [file] })) await navigator.share({ files: [file], text, title: 'English-Challenge' });
    else await navigator.share({ text, title: 'English-Challenge' });
    return 'shared';
  } catch (e) {
    return (e as Error).name === 'AbortError' ? 'cancelled' : 'unsupported';
  }
}

/** One image for all shown rounds; large histories can always be shared as text. */
export async function combinedResultImage(rounds: ChallengeResult[], locale: 'de' | 'en'): Promise<Blob | null> {
  const height = 220 + rounds.reduce((n, r) => n + 96 + Math.ceil(r.words.length / 2) * 55, 0);
  if (typeof document === 'undefined' || height > 4000) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, height);
  g.fillStyle = '#6326bd'; g.fillRect(0, 0, canvas.width, 185);
  g.fillStyle = '#fff'; g.font = 'bold 42px sans-serif';
  g.fillText(locale === 'de' ? 'English Trainer · Spielzeitübersicht' : 'English Trainer · Screen time summary', 44, 64);
  g.font = 'bold 56px sans-serif';
  g.fillText(`${rounds.reduce((n, r) => n + r.minutes, 0)} min · ${rounds.length} ${locale === 'de' ? 'Runden' : 'rounds'}`, 44, 133);
  let y = 216;
  for (const r of rounds) {
    g.fillStyle = '#ede7f9'; g.fillRect(32, y, 1016, 62);
    g.fillStyle = '#171126'; g.font = 'bold 31px sans-serif';
    const date = r.finishedAt.toLocaleString(locale === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    g.fillText(`${date} · ${r.correct}/${r.total} · ${r.minutes} min`, 50, y + 42, 980);
    r.words.forEach((w, i) => {
      const x = 50 + (i % 2) * 510;
      const line = y + 105 + Math.floor(i / 2) * 55;
      const word = w.english.replace(/\s+/g, ' ');
      g.font = '29px sans-serif'; g.fillStyle = w.correct ? '#087738' : '#9d2243';
      g.fillText(w.correct ? '✓' : '✗', x, line);
      g.fillStyle = '#171126'; g.fillText(word, x + 40, line, 440);
      if (!w.correct) g.fillRect(x + 40, line - 9, Math.min(g.measureText(word).width, 440), 2);
    });
    y += 96 + Math.ceil(r.words.length / 2) * 55;
  }
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

export async function shareChallengeOverview(text: string, blob?: Blob | null): Promise<ShareOutcome> {
  if (!navigator.share) return 'unsupported';
  try {
    const file = blob && typeof File !== 'undefined' ? new File([blob], 'english-trainer-spielzeit.png', { type: 'image/png' }) : null;
    const data: ShareData = { text, title: 'English Trainer' };
    await navigator.share(file && navigator.canShare?.({ files: [file] }) ? { ...data, files: [file] } : data);
    return 'shared';
  } catch (e) {
    return (e as Error).name === 'AbortError' ? 'cancelled' : 'unsupported';
  }
}
