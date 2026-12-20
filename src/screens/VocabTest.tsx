import { useMemo, useState } from 'react';
import { acceptedAnswers, checkAnswer } from '../domain/answerCheck';
import { gapSource } from '../domain/planner';
import { inScope, listUnits, pageBounds, type Scope } from '../domain/scope';
import type { Item } from '../domain/types';
import { useApp, useSnapshot } from '../state';
import { NavBar, useConfirm } from '../ui/components';

function randomOrder(items: Item[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function VocabTestScreen() {
  const { L } = useApp();
  const snap = useSnapshot();
  const { confirm, dialog } = useConfirm();
  const [mode, setMode] = useState<'pages' | 'unit' | 'manual'>('pages');
  const [unit, setUnit] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [query, setQuery] = useState('');
  const [manual, setManual] = useState<string[]>([]);
  const [queue, setQueue] = useState<Item[]>([]);
  const [given, setGiven] = useState('');
  const [attempts, setAttempts] = useState<{ given: string; expected: string; correct: boolean }[]>([]);
  const items = useMemo(() => (snap?.items ?? []).filter(i => !i.archived), [snap]);
  const units = useMemo(() => listUnits(items), [items]);
  const bounds = useMemo(() => pageBounds(items), [items]);
  const matches = items.filter(i => !query.trim() || [i.english, i.german, i.unit ?? ''].some(v => v.toLowerCase().includes(query.trim().toLowerCase())));
  const hasPages = !!(from || to) && !(from && to && Number(from) > Number(to));
  const scope: Scope = { unit: mode === 'unit' ? unit : undefined, pageFrom: mode === 'pages' && from ? Number(from) : undefined, pageTo: mode === 'pages' && (to || from) ? Number(to || from) : undefined };
  const eligible = mode === 'manual' ? items.filter(i => manual.includes(i.id))
    : (mode === 'unit' ? unit : hasPages) ? items.filter(i => inScope(i, scope)) : [];
  const count = Math.min(20, eligible.length);
  const title = L('Vokabeltest üben', 'Practise a vocabulary test');
  const item = queue[attempts.length];
  const gap = item ? gapSource(item) : null;
  const reset = () => { setQueue([]); setAttempts([]); setGiven(''); };
  const answer = (value: string) => {
    if (!item) return;
    const r = checkAnswer(value, gap ? [gap.answer] : acceptedAnswers(item, 'de-en'), { typoTolerance: false });
    setAttempts(prev => [...prev, { given: value.trim(), expected: r.target, correct: r.verdict === 'correct' }]);
    setGiven('');
  };
  if (!snap) return <main className="page" aria-busy="true" />;

  if (queue.length) return (
    <main className="page stack">
      <NavBar title={title} />
      {dialog}
      {item ? (
        <form className="card stack" onSubmit={e => { e.preventDefault(); if (given.trim()) answer(given); }}>
          <div className="small muted" role="status">{attempts.length + 1} / {queue.length}</div>
          <div className="primary">{item.german}</div>
          {gap && <p lang="en" style={{ margin: 0 }}>{gap.before}<strong>_____</strong>{gap.after}</p>}
          <label className="field">{gap ? L('Fehlendes Wort auf Englisch', 'Missing word in English') : L('Englische Übersetzung', 'English translation')}
            <input className="input" value={given} onChange={e => setGiven(e.target.value)} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} />
          </label>
          <button type="submit" className="btn block" disabled={!given.trim()}>{L('Weiter', 'Next')}</button>
          <button type="button" className="btn ghost" onClick={() => answer('')}>{L('Überspringen', 'Skip')}</button>
          <button type="button" className="btn ghost" onClick={async () => {
            if (await confirm(L('Test abbrechen?', 'Quit the test?'), L('Diese Testrunde wird verworfen.', 'This test round will be discarded.'))) reset();
          }}>{L('Test abbrechen', 'Quit test')}</button>
        </form>
      ) : (
        <section className="card stack">
          <h2>{L('Testergebnis', 'Test result')}: {attempts.filter(a => a.correct).length} / {queue.length}</h2>
          <ol>
            {attempts.map((a, i) => <li key={queue[i].id}><strong>{a.correct ? '✓' : '✗'} {queue[i].german}</strong><br />
              {!a.correct && a.given && <><s lang="en">{a.given}</s>{' → '}</>}<span lang="en">{a.expected}</span>
            </li>)}
          </ol>
          <button className="btn block" onClick={reset}>{L('Zur Auswahl', 'Back to selection')}</button>
        </section>
      )}
    </main>
  );

  return (
    <main className="page stack">
      <NavBar title={title} back="/home" />
      <div className="chips wrap" aria-label={L('Auswahlart', 'Selection type')}>
        {([['pages','Seiten','Pages'], ['unit','Unit','Unit'], ['manual','Eigene Auswahl','My selection']] as const).map(([m,de,en]) => (
          <button type="button" key={m} className="chip" aria-pressed={mode === m} onClick={() => setMode(m)}>{L(de,en)}</button>
        ))}
      </div>
      {mode === 'pages' && <div className="row">
        <label className="field grow">{L('Von Seite','From page')}<input className="input" inputMode="numeric" placeholder={bounds ? String(bounds.min) : ''} value={from} onChange={e => setFrom(e.target.value.replace(/\D/g,''))} /></label>
        <label className="field grow">{L('Bis Seite','To page')}<input className="input" inputMode="numeric" placeholder={bounds ? String(bounds.max) : ''} value={to} onChange={e => setTo(e.target.value.replace(/\D/g,''))} /></label>
      </div>}
      {mode === 'unit' && <label className="field">{L('Unit auswählen','Choose a unit')}
        <select className="select" value={unit} onChange={e => setUnit(e.target.value)}><option value="">{L('Bitte wählen','Please select')}</option>{units.map(u => <option key={u.unit}>{u.unit}</option>)}</select>
      </label>}
      {mode === 'manual' && <section className="card stack">
        <label className="field">{L('Vokabeln suchen','Find vocabulary')}<input className="input" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <div style={{ maxHeight: 280, overflow: 'auto' }}>
          {matches.map(i => <label key={i.id} className="row" style={{ minHeight: 38, gap: 8 }}><input type="checkbox" checked={manual.includes(i.id)} onChange={e => setManual(e.target.checked ? [...manual, i.id] : manual.filter(id => id !== i.id))} />{i.english} · {i.german}</label>)}
          {!matches.length && <p className="small muted">{L('Keine Treffer','No matches')}</p>}
        </div>
      </section>}
      <p className="small muted" role="status">{L(`${count} von ${eligible.length} Wörtern im Test. Mit Lückensatz, wenn vorhanden; sonst Übersetzung. Die Auswertung kommt erst am Ende. Keine Spielzeit.`, `${count} of ${eligible.length} words in the test. Fill the gap when an example exists; otherwise translate. Results at the end. No screen time.`)}</p>
      <button className="btn block big" disabled={!count} onClick={() => setQueue(randomOrder(eligible).slice(0, count))}>{L('Vokabeltest starten','Start vocabulary test')}</button>
    </main>
  );
}
