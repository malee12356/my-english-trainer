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
