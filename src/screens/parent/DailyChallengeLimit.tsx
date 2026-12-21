import { useState } from 'react';
import { isDailyChallengeLimit } from '../../domain/challenge';
import { useApp } from '../../state';

export function DailyChallengeLimit({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { L } = useApp();
  const valid = value === '' || (/^\d+$/.test(value) && isDailyChallengeLimit(Number(value)));
  return <label className="field">
    {L('Maximale Spielzeit pro Tag (Minuten)', 'Maximum screen time per day (minutes)')}
    <input className="input" type="text" inputMode="numeric" maxLength={4} value={value}
      onChange={e => onChange(e.target.value)} aria-invalid={!valid} placeholder={L('Kein Limit', 'Unlimited')} />
    <small className="muted">{L('Leer = kein Limit. 0 oder Schritte von 5 Minuten.', 'Blank = unlimited. Use 0 or steps of 5 minutes.')}</small>
    {!valid && <small role="alert">{L('Bitte eine Zahl von 0 bis 1440 in Fünferschritten eingeben.', 'Enter a number from 0 to 1440 in steps of five.')}</small>}
  </label>;
}

export function SavedDailyChallengeLimit({ limit, save }: { limit?: number | null; save: (value: number | null) => Promise<void> }) {
  const { L, toast } = useApp();
  const [value, setValue] = useState(limit == null ? '' : String(limit));
  const parsed = value === '' ? null : /^\d+$/.test(value) ? Number(value) : NaN;
  return <div className="stack">
    <DailyChallengeLimit value={value} onChange={setValue} />
    <button className="btn small secondary" disabled={!isDailyChallengeLimit(parsed) || parsed === (limit ?? null)} onClick={async () => {
      if (!isDailyChallengeLimit(parsed)) return;
      try { await save(parsed); toast(L('Tageslimit gespeichert.', 'Daily limit saved.')); }
      catch { toast(L('Tageslimit konnte nicht gespeichert werden.', 'Could not save the daily limit.')); }
    }}>{L('Tageslimit speichern', 'Save daily limit')}</button>
  </div>;
}
