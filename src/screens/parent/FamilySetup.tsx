import { useEffect, useRef, useState } from 'react';
import { applyFamilyPackage, chooseProfile } from '../../db/repo';
import { MAX_FAMILY_BYTES, planFamilyVocab, previewVocab, readFamilyPackage, writeFamilyPackage, type FamilyPackage } from '../../domain/familyPackage';
import { KID_GRADES, gradeInfo, type KidGrade } from '../../domain/grades';
import { makeLock, PIN_RE } from '../../domain/parental';
import { buildPrompt, DEFAULT_KID_PROMPT_OPTIONS } from '../../domain/promptBuilder';
import { scopeLabel } from '../../domain/scope';
import { navigate, useApp, useSnapshot } from '../../state';
import { NavBar, useConfirm } from '../../ui/components';
import { copyText, readFileAsText, saveFile } from '../../ui/files';
import { isDailyChallengeLimit } from '../../domain/challenge';
import { DailyChallengeLimit } from './DailyChallengeLimit';
import { PinUnlockSheet } from './ParentUI';

const appLink = (tab: string) => `${location.origin}${location.pathname}#/${tab}`;
const name = 'English-Trainer-Elternpaket.json';

export function FamilyParentScreen() {
  const { L } = useApp();
  const [grade, setGrade] = useState<KidGrade>('5-6');
  const [words, setWords] = useState(20);
  const [limit, setLimit] = useState('');
  const dailyChallengeLimit = limit === '' ? null : /^\d+$/.test(limit) ? Number(limit) : NaN;
  const limitOK = isDailyChallengeLimit(dailyChallengeLimit);
  const [pin, setPin] = useState('');
  const [again, setAgain] = useState('');
  const [vocab, setVocab] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [message, setMessage] = useState('');
  const [fileError, setFileError] = useState('');
  const [prepared, setPrepared] = useState('');
  const [busy, setBusy] = useState(false);
  const photoPrompt = buildPrompt({ ...DEFAULT_KID_PROMPT_OPTIONS, grade, mode: 'photos' });
  let count = 0;
  let invalid = false;
  try { count = previewVocab(vocab); } catch { invalid = true; }
  const hasScope = !!(from || to);
  const rangeOK = !hasScope || (!!from && Number(from) >= 1 && Number(to || from) >= Number(from));
  const invalidate = () => { setPrepared(''); setMessage(''); };
  const make = async () => {
    if (!PIN_RE.test(pin) || pin !== again || invalid || !rangeOK || !limitOK || busy) return;
    setBusy(true);
    setMessage('');
    setPrepared('');
    try {
      const file = writeFamilyPackage({
        setup: { v: 1, profile: 'kid', grade, words, minutesPerWord: 1, dailyChallengeLimit, lock: await makeLock(pin) },
        vocab,
        assignment: hasScope ? { pageFrom: Number(from), pageTo: Number(to || from) } : undefined,
      });
      setPrepared(file);
      setMessage(L('Paket bereit. Jetzt privat ans Kindergerät schicken.', 'Package ready. Send it privately to the child’s device.'));
    } catch { setMessage(L('Paket konnte nicht erstellt werden. Prüfe Eingaben und Dateigröße.', 'Could not create the package. Check the fields and file size.')); }
    finally { setBusy(false); }
  };
  return <main className="page no-tabbar stack">
    <NavBar title={L('Für Eltern', 'For parents')} back="/home" />
    <h1>My English Trainer</h1>
    <p>{L('Einstellungen und Vokabeln in einer Datei. Kein Konto, keine Eltern-App.', 'Settings and vocabulary in one file. No account or parent app required.')}</p>
    <section className="kid-card blue stack">
      <h2>{L('1. Regeln festlegen','1. Set the rules')}</h2>
      <label className="field">{L('Klassenstufe','School year')}<select className="select" value={grade} onChange={e => { invalidate(); setGrade(e.target.value as KidGrade); }}>{KID_GRADES.map(g => <option key={g.id} value={g.id}>{L(g.de,g.en)}</option>)}</select></label>
      <label className="field">{L('Wörter pro Runde','Words per round')}<select className="select" value={words} onChange={e => { invalidate(); setWords(Number(e.target.value)); }}>{[10,15,20,25,30].map(n => <option key={n}>{n}</option>)}</select></label>
      <DailyChallengeLimit value={limit} onChange={v => { invalidate(); setLimit(v); }} />
      <p className="small">{L('Je 5 richtige Wörter bringen 5 Minuten. Die App schaltet keine Bildschirmzeit frei.', 'Each block of 5 correct words earns 5 minutes. The app does not unlock device screen time.')}</p>
      <div className="grid-2">
        <label className="field">{L('Eltern-PIN','Parent PIN')}<input className="input" type="password" autoComplete="new-password" inputMode="numeric" maxLength={8} value={pin} onChange={e => { invalidate(); setPin(e.target.value.replace(/\D/g,'')); }} /></label>
        <label className="field">{L('PIN wiederholen','Repeat PIN')}<input className="input" type="password" autoComplete="new-password" inputMode="numeric" maxLength={8} value={again} onChange={e => { invalidate(); setAgain(e.target.value.replace(/\D/g,'')); }} /></label>
      </div>
      <p className="small muted">{L('4–8 Ziffern. Für spätere Änderungen dieselbe PIN verwenden.', '4–8 digits. Use the same PIN for later changes.')}</p>
    </section>
    <section className="kid-card teal stack">
      <h2>{L('2. Vokabeln hinzufügen (optional)','2. Add vocabulary (optional)')}</h2>
      <details>
        <summary>{L('Vokabeln aus Buchfotos erstellen','Create vocabulary from book photos')}</summary>
        <ol><li>{L('Foto-Prompt kopieren und in einen neuen ChatGPT-Chat einfügen.','Copy the photo prompt into a new ChatGPT chat.')}</li>
          <li>{L('Die Vokabelfotos in derselben Nachricht anhängen.','Attach the vocabulary photos to the same message.')}</li>
          <li>{L('Die fertige JSON-Datei hier auswählen oder den JSON-Text einfügen.','Choose the JSON file here or paste the JSON text.')}</li></ol>
        <textarea readOnly value={photoPrompt} className="textarea" aria-label={L('Foto-Prompt','Photo prompt')} rows={4} />
        <button className="btn secondary block" onClick={async () => setMessage(await copyText(photoPrompt) ? L('Foto-Prompt kopiert.','Photo prompt copied.') : L('Bitte den angezeigten Prompt markieren und kopieren.','Select and copy the prompt shown.'))}>{L('Foto-Prompt kopieren','Copy photo prompt')}</button>
      </details>
      <label className="field">{L('Vokabeldatei auswählen (JSON oder CSV)','Choose vocabulary file (JSON or CSV)')}
        <input type="file" accept=".json,.csv,.txt,application/json,text/csv,text/plain" onChange={async e => {
          const file = e.target.files?.[0];
          if (!file) return;
          invalidate(); setFileError('');
          try { setVocab(await readFileAsText(file, MAX_FAMILY_BYTES)); }
          catch { setFileError(L('Die Vokabeldatei konnte nicht gelesen werden (maximal 2 MB).','Could not read the file (limit: 2 MB).')); }
        }} />
      </label>
      <label className="field">{L('Oder JSON / CSV einfügen','Or paste JSON / CSV')}<textarea className="textarea" rows={3} value={vocab} onChange={e => { invalidate(); setFileError(''); setVocab(e.target.value); }} /></label>
      {(invalid || fileError) && <p role="alert">{fileError || L('Mindestens eine Zeile ist ungültig. Jede braucht Englisch und Deutsch.','At least one row is invalid. Each needs English and German.')}</p>}
      {count > 0 && <p role="status">{L(`${count} Wörter für das Paket erkannt.`, `${count} words detected for the package.`)}</p>}
      <details><summary>{L('Hausaufgabenseiten festlegen (optional)','Set homework pages (optional)')}</summary>
        <div className="grid-2">
          <label className="field">{L('Von Seite','From page')}<input className="input" inputMode="numeric" maxLength={5} value={from} onChange={e => { invalidate(); setFrom(e.target.value.replace(/\D/g,'')); }} /></label>
          <label className="field">{L('Bis Seite','To page')}<input className="input" inputMode="numeric" maxLength={5} value={to} onChange={e => { invalidate(); setTo(e.target.value.replace(/\D/g,'')); }} /></label>
        </div>
        {!rangeOK && <p role="alert">{L('Bitte einen gültigen Seitenbereich eingeben.','Enter a valid page range.')}</p>}
      </details>
    </section>
    <section className="kid-card purple stack">
      <h2>{L('3. Paket ans Kind schicken','3. Send the package to your child')}</h2>
      <button className="btn block" disabled={!PIN_RE.test(pin) || pin !== again || invalid || !!fileError || !rangeOK || !limitOK || busy} onClick={() => void make()}>{L('Elternpaket erstellen','Create parent package')}</button>
      {prepared && <button className="btn block secondary" onClick={() => void saveFile(name, prepared, 'application/json')}>{L('Elternpaket teilen oder speichern','Share or save parent package')}</button>}
      <button className="btn ghost" onClick={async () => setMessage(await copyText(appLink('kids')) ? L('Kids-Link kopiert.','Kids link copied.') : appLink('kids'))}>{L('Kids-Link kopieren','Copy Kids link')}</button>
      {message && <p role="status">{message}</p>}
    </section>
  </main>;
}

export function FamilyChildScreen() {
  const { L, lang, settings, updateSettings, bump, toast, parentLocked, lockParent } = useApp();
  const snap = useSnapshot();
  const { confirm, dialog } = useConfirm();
  const [qr, setQr] = useState('');
  const [data, setData] = useState<FamilyPackage | null>(null);
  const [error, setError] = useState('');
  const [waiting, setWaiting] = useState(false);
  const busy = useRef(false);
  const [unlock, setUnlock] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const parents = appLink('parents');
  useEffect(() => {
    let active = true;
    void import('qrcode').then(m => m.default.toDataURL(parents, { errorCorrectionLevel: 'M', width: 280, margin: 3 }))
      .then(url => { if (active) setQr(url); }).catch(() => undefined);
    return () => { active = false; };
  }, [parents]);
  const plan = data && snap ? planFamilyVocab(data.vocab, snap.items, snap.categories) : null;
  const inspect = async (file?: File) => {
    if (!file || busy.current) return;
    setData(null);
    setError('');
    try { setData(readFamilyPackage(await readFileAsText(file, MAX_FAMILY_BYTES))); }
    catch { setError(L('Kein gültiges Elternpaket. Wähle die Datei, die auf der Elternseite erstellt wurde.', 'Invalid parent package. Choose the file created on the parent page.')); }
  };
  const sameLock = settings.parentLock?.hash === data?.setup.lock.hash;
  const commit = async (verified = false) => {
    if (!data || !snap || busy.current) return;
    if (settings.parentLock && !sameLock && parentLocked && !verified) { setUnlock(true); return; }
    busy.current = true;
    setWaiting(true);
    try {
      const added = await applyFamilyPackage(data, settings.parentLock?.hash, verified || !parentLocked);
      await updateSettings({});
      lockParent();
      bump();
      toast(L(`Elternpaket übernommen · ${added} neue Wörter`, `Parent package applied · ${added} new words`));
      navigate('/home', true);
    } catch { setError(L('Paket nicht übernommen. Bitte Eltern-PIN und Datei prüfen.', 'Package was not applied. Check the parent PIN and file.')); }
    finally { busy.current = false; setWaiting(false); }
  };
  const openKids = async () => {
    if (settings.profile === 'kid') { navigate('/home'); return; }
    if (!settings.profileChosen || await confirm(L('Zur Kids-Ansicht wechseln?', 'Switch to Kids?'), L('Deine Vokabeln und der Lernstand bleiben auf diesem Gerät erhalten.', 'Vocabulary and learning history stay on this device.'))) {
      await chooseProfile('kid');
      await updateSettings({}); bump(); navigate('/home', true);
    }
  };

  return <main className="page no-tabbar stack">
    <NavBar title={L('Mit Eltern einrichten','Set up with a parent')} back="/home" />
    {dialog}
    <h1>My English Trainer Kids</h1>
    <section className="card center stack">
      <p>{L('Ein Elternteil scannt diesen Code mit seiner Kamera. Die Elternseite öffnet sich im Browser.', 'A parent scans this code with their camera. The parent page opens in their browser.')}</p>
      {qr && <img src={qr} alt={L('QR-Code zur Elternseite','QR code for the parent page')} width="240" height="240" style={{ maxWidth: '100%', height: 'auto', margin: 'auto' }} />}
      <a className="btn secondary" href={parents}>{L('Elternseite auf diesem Gerät öffnen','Open parent page on this device')}</a>
      <button className="btn ghost" onClick={async () => toast(await copyText(parents) ? L('Eltern-Link kopiert.','Parent link copied.') : parents)}>{L('Eltern-Link kopieren','Copy parent link')}</button>
    </section>
    <section className="card stack">
      <p className="small">{L('Wenn du das Paket erhalten hast: Speichere es in „Dateien“ oder „Downloads“ und wähle es hier aus.', 'When you get the package, save it to Files or Downloads and choose it here.')}</p>
      <input ref={fileRef} type="file" accept=".json,application/json" className="sr-only" aria-label={L('Elternpaket-Datei auswählen','Choose parent package file')} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void inspect(f); }} />
      <button className="btn block" disabled={waiting} onClick={() => fileRef.current?.click()}>{L('Elternpaket öffnen','Open parent package')}</button>
      {error && <p role="alert">{error}</p>}
      {data && snap && <section className="banner ok stack" aria-label={L('Paketvorschau','Package preview')}>
        <strong>{L('Paketvorschau','Package preview')}</strong>
        <p>{L(gradeInfo(data.setup.grade).de, gradeInfo(data.setup.grade).en)} · {data.setup.words} {L('Wörter pro Runde','words per round')}</p>
        {data.setup.dailyChallengeLimit !== undefined && <p>{data.setup.dailyChallengeLimit === null
          ? L('Kein Tageslimit für die Spielzeit.', 'No daily screen time limit.')
          : L(`Tageslimit: ${data.setup.dailyChallengeLimit} Minuten`, `Daily limit: ${data.setup.dailyChallengeLimit} minutes`)}</p>}
        <p>{L(`${plan?.counts.new ?? 0} neue Wörter. Vorhandene Wörter und Lernfortschritt bleiben unverändert.`, `${plan?.counts.new ?? 0} new words. Existing words and learning history are kept.`)}</p>
        {data.assignment && <p>{L('Hausaufgabe','Assignment')}: {scopeLabel(data.assignment, lang)}</p>}
        {plan && <ul>{plan.rows.slice(0, 5).map(r => <li key={r.index}>{r.draft?.english} · {r.draft?.german}</li>)}</ul>}
        <button className="btn block" disabled={waiting} onClick={() => void commit()}>{L('Übernehmen','Apply')}</button>
      </section>}
    </section>
    <button className="btn secondary" disabled={waiting} onClick={() => void openKids()}>{settings.profile === 'kid' ? L('Zur Kids-Startseite','Go to Kids home') : L('Ohne Paket als Kind starten','Start as a kid without package')}</button>
    <PinUnlockSheet open={unlock} onClose={() => setUnlock(false)} onUnlocked={() => void commit(true)} />
  </main>;
}
