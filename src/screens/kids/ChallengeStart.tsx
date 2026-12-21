import { useMemo } from 'react';
import { DEFAULT_CHALLENGE_WORDS, minutesEarnedToday, planChallenge, remainingChallengeMinutes, rewardMinutes } from '../../domain/challenge';
import { inScope, scopeLabel } from '../../domain/scope';
import { indexProgress } from '../../domain/planner';
import { navigate, useApp, useSnapshot } from '../../state';
import { detectSpeechCapabilities } from '../../speech/capabilities';
import { NavBar } from '../../ui/components';
import { RobotSays } from '../../ui/Robot';

export function ChallengeStart() {
  const { L, lang, settings } = useApp();
  const snap = useSnapshot();
  const words = settings.challengeWords ?? DEFAULT_CHALLENGE_WORDS;
  const stt = detectSpeechCapabilities();
  const assigned = settings.profile === 'kid' ? settings.activeHomework : undefined;
  const eligible = useMemo(() => snap?.items.filter((i) => !i.archived && inScope(i, assigned ?? {})) ?? [], [snap, assigned]);
  const round = useMemo(() => snap ? planChallenge(eligible, indexProgress(snap.progress), new Date(), words, "writing", snap.logs) : [], [snap, eligible, words]);
  const available = round.length;
  const fresh = round.filter(word => word.isNew).length;
  if (!snap) return <main className="page" aria-busy="true" />;
  const today = minutesEarnedToday(snap.sessions);
  const remaining = remainingChallengeMinutes(settings.dailyChallengeLimit, today);
  const max = Math.min(rewardMinutes(available), remaining);

  return (
    <main className="page">
      <NavBar title={L('Spielzeit verdienen', 'Earn screen time')} back="/home" />
      <div className="stack">
        {assigned && <div className="banner ok" role="status">📚 {L('Aktuelle Hausaufgabe', 'Current assignment')}: {scopeLabel(assigned, lang)}</div>}
        {available > 0 && <RobotSays mood="happy" stage={3}>
          {L(
            `Heute in der Runde: ${fresh} neue Wörter und ${available - fresh} Wiederholungen. ${remaining === 0 ? 'Tageslimit erreicht, du kannst weiterüben.' : `Bis zu ${max} Minuten Spielzeit!`}`,
            `This round: ${fresh} new words and ${available - fresh} review words. ${remaining === 0 ? 'Daily limit reached; you can keep practising.' : `Earn up to ${max} minutes!`}`,
          )}
        </RobotSays>}
        {available > 0 && <p className="small muted" role="status">{L(`${eligible.length} Wörter im Übungsbereich · ${fresh} neu in dieser Runde`, `${eligible.length} words in scope · ${fresh} new this round`)}</p>}
        <div className="kid-card yellow">
          <strong>📏 {L('So geht’s', 'How it works')}</strong>
          <ul className="small" style={{ margin: '6px 0 0', paddingLeft: 18 }}>
            <li>{L('Du siehst das deutsche Wort und schreibst (oder sprichst) das englische.', 'You see the German word and write (or say) the English one.')}</li>
            <li>{L('Je 5 richtige Wörter bringen 5 Minuten. Beispiel: 9 richtig = 5 Minuten.', 'Every 5 correct words earn 5 minutes. Example: 9 right = 5 minutes.')}</li>
            <li>{L('Du kannst mehrere Runden gesammelt als Übersicht teilen.', 'You can share multiple rounds in one summary.')}</li>
          </ul>
        </div>
        {today > 0 && <div className="banner ok small">🎮 {L(`Heute schon verdient: ${today} Minuten`, `Earned today: ${today} minutes`)}</div>}
        {settings.dailyChallengeLimit != null && <p className="small muted">{L(`Tageslimit: ${settings.dailyChallengeLimit} Minuten`, `Daily limit: ${settings.dailyChallengeLimit} minutes`)}</p>}
        <button className="btn block secondary" onClick={() => navigate('/challenge-history')}>🎮 {L('Spielzeitübersicht', 'Screen time summary')}</button>
        {available === 0 ? (
          <div className="banner">{assigned
            ? eligible.length
              ? L('Gerade sind keine Wörter dran. Sichere Wörter machen eine Pause.', 'No words are due right now. Well-known words take a break.')
              : L('Für diese Hausaufgabe sind keine Vokabeln verfügbar. Bitte lass die Aufgabe in den Einstellungen prüfen.', 'No words are available for this assignment. Ask a parent to check it in Settings.')
            : L('Super – gerade gibt es keine unsicheren Wörter. Lade neue Vokabeln oder lerne erst neue Wörter.', 'Great – no unsure words right now. Load or learn new words first.')}</div>
        ) : (
          <>
            <button className="btn block big" onClick={() => navigate('/session?mode=challenge&answer=writing')}>
              ✍️ {L('Mit Schreiben starten', 'Start with writing')}
            </button>
            <button className="btn block big secondary" disabled={!stt.recognitionUsable || settings.sttConsent === 'denied'} onClick={() => navigate('/session?mode=challenge&answer=speaking')}>
              🎙️ {L('Mit Sprechen starten', 'Start with speaking')}
            </button>
            {!stt.recognitionUsable && <p className="tiny muted center" style={{ margin: 0 }}>{L('Sprechen geht nur mit Internet und Spracherkennung.', 'Speaking needs internet and speech recognition.')}</p>}
          </>
        )}
      </div>
    </main>
  );
}
