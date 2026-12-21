import { useEffect, useMemo, useState } from 'react';
import { combinedChallengeShareText, completedChallenges, minutesEarnedToday } from '../../domain/challenge';
import { dayKey } from '../../domain/stats';
import { useApp, useSnapshot } from '../../state';
import { NavBar, Segmented } from '../../ui/components';
import { copyText } from '../../ui/files';
import { combinedResultImage, shareChallengeOverview, whatsappUrl } from '../../ui/share';

export function ChallengeHistory() {
  const { L, lang, toast } = useApp();
  const snap = useSnapshot();
  const [scope, setScope] = useState<'today' | 'recent'>('today');
  const [prepared, setPrepared] = useState<{ key: string; blob: Blob | null }>();
  const today = dayKey(new Date());
  const rounds = useMemo(() => {
    const all = completedChallenges(snap?.sessions ?? []);
    return scope === 'today' ? all.filter(r => dayKey(r.finishedAt) === today) : all.slice(0, 3);
  }, [snap, scope, today]);
  const text = combinedChallengeShareText(rounds, lang);
  useEffect(() => {
    let current = true;
    if (rounds.length) void combinedResultImage(rounds, lang)
      .then(blob => { if (current) setPrepared({ key: text, blob }); })
      .catch(() => { if (current) setPrepared({ key: text, blob: null }); });
    return () => { current = false; };
  }, [rounds, text, lang]);
  const total = rounds.reduce((n, r) => n + r.minutes, 0);
  const dailyLimit = snap?.settings.dailyChallengeLimit;
  const earnedToday = minutesEarnedToday(snap?.sessions ?? []);
  return <main className="page stack">
    <NavBar title={L('Spielzeitübersicht', 'Screen time summary')} back="/challenge" />
    {snap && <>
      <div className="kid-card teal">
        <strong>🎮 {L(`Heute verdient: ${earnedToday} Minuten`, `Earned today: ${earnedToday} minutes`)}</strong>
        {dailyLimit != null && <div className="small">{L(`Tageslimit: ${dailyLimit} Minuten`, `Daily limit: ${dailyLimit} minutes`)}</div>}
      </div>
      <Segmented label={L('Zeitraum', 'Period')} value={scope} onChange={setScope}
        options={[{ value: 'today', label: L('Heute', 'Today') }, { value: 'recent', label: L('Letzte 3 Runden', 'Last 3 rounds') }]} />
      {rounds.length ? <>
        <section className="hero center" aria-label={L('Gesamtergebnis', 'Combined result')}>
          <strong>{L(`${total} Minuten gesamt`, `${total} minutes total`)}</strong>
          <div className="small">{L(`${rounds.length} abgeschlossene Runden`, `${rounds.length} completed rounds`)}</div>
        </section>
        <button className="btn block" disabled={prepared?.key !== text} onClick={async () => {
          const outcome = await shareChallengeOverview(text, prepared?.blob);
          if (outcome === 'shared') toast(L('Geteilt ✓', 'Shared ✓'));
          if (outcome === 'unsupported') toast(await copyText(text) ? L('Übersicht kopiert', 'Summary copied') : L('Teilen nicht möglich', 'Sharing not possible'));
        }}>📤 {L('Übersicht teilen', 'Share summary')}</button>
        <a className="btn block secondary" href={whatsappUrl(text)} target="_blank" rel="noopener noreferrer">💬 {L('Per WhatsApp senden', 'Send via WhatsApp')}</a>
        <p className="small muted">{L('Teilen setzt die gesammelten Minuten nicht zurück.', 'Sharing does not reset earned minutes.')}</p>
        <section className="card stack">
          {rounds.map((r, i) => <details key={r.finishedAt.toISOString() + i}>
            <summary>{r.finishedAt.toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'short', timeStyle: 'short' })} · {r.correct}/{r.total} · {r.minutes} min</summary>
            {r.words.length
              ? <ul>{r.words.map(w => <li key={w.id}>{w.correct ? '✓ ' : '✗ '}{w.correct ? w.english : <s>{w.english}</s>}</li>)}</ul>
              : <p className="small">{L('Aus einer älteren App-Version. Keine Wortdetails gespeichert.', 'From an older app version. No word details saved.')}</p>}
          </details>)}
        </section>
      </> : <p className="banner">{L('Noch keine abgeschlossene Challenge in diesem Zeitraum.', 'No completed challenges in this period yet.')}</p>}
    </>}
  </main>;
}
