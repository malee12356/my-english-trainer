import { useState } from 'react';
import { inScope, listUnits, scopeLabel } from '../../domain/scope';
import type { Settings } from '../../domain/types';
import { useApp, useSnapshot } from '../../state';

type Assignment = NonNullable<Settings['activeHomework']>;

export function ActiveHomeworkSettings() {
  const { L, lang, settings, updateSettings, toast, parentLocked } = useApp();
  const snap = useSnapshot();
  const active = settings.activeHomework;
  const pages = active && 'pageFrom' in active ? active : undefined;
  const [mode, setMode] = useState<'pages' | 'unit'>(active && 'unit' in active ? 'unit' : 'pages');
  const [unit, setUnit] = useState(active && 'unit' in active ? active.unit : '');
  const [from, setFrom] = useState(pages ? String(pages.pageFrom) : '');
  const [to, setTo] = useState(pages ? String(pages.pageTo) : '');
  const [saving, setSaving] = useState(false);
  if (parentLocked) return null;
  const units = listUnits(snap?.items ?? []);
  const first = Number(from);
  const last = Number(to || from);
  const validPages = Number.isSafeInteger(first) && Number.isSafeInteger(last) && first > 0 && last >= first;
  const draft: Assignment | undefined = mode === 'unit'
    ? unit ? { unit } : undefined
    : validPages ? { pageFrom: first, pageTo: last } : undefined;
  const count = draft ? (snap?.items ?? []).filter((item) => inScope(item, draft)).length : 0;

  async function save(next: Assignment | undefined) {
    setSaving(true);
    try {
      await updateSettings({ activeHomework: next });
      toast(next ? L('Hausaufgabe gespeichert', 'Assignment saved') : L('Hausaufgabe entfernt', 'Assignment cleared'));
    } catch {
      toast(L('Die Änderung konnte nicht gespeichert werden.', 'Could not save this change.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="stack" aria-label={L('Aktuelle Hausaufgabe', 'Current assignment')}>
      <strong>📚 {L('Aktuelle Hausaufgabe', 'Current assignment')}</strong>
      <span className="small muted">
        {active ? L(`Aktiv: ${scopeLabel(active, lang)}`, `Active: ${scopeLabel(active, lang)}`) : L('Keine Aufgabe festgelegt.', 'No assignment set.')}
        {' '}{L('Solange sie aktiv ist, nutzt „Spielzeit verdienen“ nur diese Vokabeln.', 'While active, “Earn screen time” only uses these words.')}
      </span>
      <label className="field">
        <span>{L('Aufgabe festlegen nach', 'Set assignment by')}</span>
        <select className="select" value={mode} onChange={(e) => setMode(e.target.value === 'unit' ? 'unit' : 'pages')}>
          <option value="pages">{L('Buchseiten', 'Book pages')}</option>
          <option value="unit">Unit</option>
        </select>
      </label>
      {mode === 'unit' ? (
        <label className="field">
          <span>{L('Unit für die Hausaufgabe', 'Assignment unit')}</span>
          <select className="select" value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="">{L('Unit wählen', 'Choose unit')}</option>
            {units.map((u) => <option key={u.unit} value={u.unit}>{u.unit}</option>)}
          </select>
        </label>
      ) : (
        <div className="grid-2">
          <label className="field">
            <span>{L('Von Seite', 'From page')}</span>
            <input className="input" inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label className="field">
            <span>{L('Bis Seite (optional)', 'To page (optional)')}</span>
            <input className="input" inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value.replace(/\D/g, ''))} />
          </label>
        </div>
      )}
      <span className="small muted" role="status">
        {draft ? L(`${count} passende Vokabeln`, `${count} matching words`) : from && mode === 'pages' ? L('Bitte einen gültigen Seitenbereich angeben.', 'Enter a valid page range.') : null}
      </span>
      <div className="row wrap">
        <button className="btn small" disabled={!draft || !count || saving} onClick={() => void save(draft)}>{L('Hausaufgabe speichern', 'Save assignment')}</button>
        {active && <button className="btn small secondary" disabled={saving} onClick={() => void save(undefined)}>{L('Hausaufgabe entfernen', 'Clear assignment')}</button>}
      </div>
    </section>
  );
}
