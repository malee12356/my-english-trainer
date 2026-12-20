import { useEffect, useState } from 'react';
import { challengeShareText, type ChallengeResult } from '../../domain/challenge';
import { useApp } from '../../state';
import { copyText } from '../../ui/files';
import { RobotSays } from '../../ui/Robot';
import { BackupNudge } from '../../ui/BackupNudge';
import { resultImage, shareResult, whatsappUrl } from '../../ui/share';
import { Confetti } from './KidParts';

/** End of the screen-time challenge: earned minutes + share with a parent. */
export function ChallengeSummary({ result, onDone }: { result: ChallengeResult; onDone: () => void }) {
  const { L, toast } = useApp();
  const [shared, setShared] = useState(false);
  const [image, setImage] = useState<Blob | null>();
  useEffect(() => {
    let mounted = true;
    void resultImage(result).then(blob => { if (mounted) setImage(blob); }).catch(() => { if (mounted) setImage(null); });
    return () => { mounted = false; };
  }, [result]);
  const text = challengeShareText(result);
  const great = result.correct >= result.total * 0.7;

  const share = async () => {
    const r = await shareResult(result, image);
    if (r === 'shared') {
      setShared(true);
      toast(L('Geteilt ✓', 'Shared ✓'));
    } else if (r === 'unsupported') {
      toast((await copyText(text)) ? L('Text kopiert – jetzt in WhatsApp einfügen', 'Text copied – paste it in WhatsApp') : L('Teilen nicht möglich', 'Sharing not possible'));
    }
  };

  return (
    <div className="stack" style={{ marginTop: 12 }}>
      {result.minutes > 0 && <Confetti />}
      <RobotSays mood={great ? 'cheer' : 'encourage'} stage={3}>
        {result.minutes > 0
          ? L(`Super! Du hast ${result.minutes} Minuten Spielzeit verdient! 🎮`, `Great! You earned ${result.minutes} minutes of screen time! 🎮`)
          : L('Diesmal noch keine Minuten – probier es gleich nochmal! 💪', 'No minutes this time – try again! 💪')}
      </RobotSays>

      <div className="hero center" aria-label={L('Ergebnis', 'Result')}>
        <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1 }}>🎮 {result.minutes} min</div>
        <div style={{ fontSize: 20, fontWeight: 750, marginTop: 8 }}>
          {L(`${result.correct} von ${result.total} Wörtern richtig`, `${result.correct} of ${result.total} words correct`)}
        </div>
        <div className="muted small">{result.finishedAt.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}</div>
      </div>

      <button className="btn block big" disabled={image === undefined} onClick={share}>
        📤 {L('Fortschritt teilen', 'Share progress')}
      </button>
      <a className="btn block secondary" href={whatsappUrl(text)} target="_blank" rel="noopener noreferrer">
        💬 {L('Per WhatsApp senden', 'Send via WhatsApp')}
      </a>
      {shared && <p className="small muted center" style={{ margin: 0 }}>{L('Jetzt auf die Freigabe der Spielzeit warten 😉', 'Now wait for your screen time to be unlocked 😉')}</p>}

      <section className="card" aria-label={L('Alle abgefragten Wörter', 'All words in this round')}>
        <h3>📝 {L('Alle abgefragten Wörter', 'All words in this round')}</h3>
        <ol style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px 16px', margin: 0, paddingInlineStart: 20 }}>
          {result.words.map(w => (
            <li key={w.id} className="small" style={{ overflowWrap: 'anywhere' }}>
              {w.correct ? <span lang="en">{w.english}</span> : <s lang="en">{w.english}</s>}
              {' '}<span style={{ color: w.correct ? 'var(--green)' : 'var(--red)' }} aria-label={w.correct ? L('richtig', 'correct') : L('falsch', 'incorrect')}>{w.correct ? '✓' : '✗'}</span>
            </li>
          ))}
        </ol>
      </section>
      <BackupNudge />
      <button className="btn block secondary" onClick={onDone}>{L('Fertig', 'Done')}</button>
    </div>
  );
}
