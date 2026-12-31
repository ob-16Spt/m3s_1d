import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Camera, CameraOff, FileText, FolderOpen, Lightbulb, Link2, Menu, Mic, MicOff, Moon, Phone, PhoneOff, Plus, Search, Send, Sun, Video, X } from 'lucide-react';
import Sidebar, { View } from './components/Sidebar';
import NoteCard from './components/NoteCard';
import AddIdeaModal from './components/AddIdeaModal';
import { Kind, Note, seed, spaces } from './data';
import { useStored } from './useStored';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function App() {
  const [notes, setNotes] = useStored<Note[]>('dropmind.notes', seed);
  const [theme, setTheme] = useStored<'light' | 'dark'>('dropmind.theme', 'light');
  const [view, setView] = useState<View>('home');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState<Note>();
  const [draft, setDraft] = useState('');
  const [kind, setKind] = useState<Kind | ''>('');
  const [deleted, setDeleted] = useState<Note>();
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [assistantMessages, setAssistantMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [assistantAttachments, setAssistantAttachments] = useState<Array<{ name: string; type: string; url: string }>>([]);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [attachmentMenu, setAttachmentMenu] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [callMicMuted, setCallMicMuted] = useState(false);
  const [callCameraEnabled, setCallCameraEnabled] = useState(false);
  const [voiceName, setVoiceName] = useStored<'Clara' | 'Hugo' | 'Camille'>('dropmind.voice', 'Clara');
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStream = useRef<MediaStream>();
  const callRecognition = useRef<{ stop: () => void }>();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); Array.from(document.querySelectorAll<HTMLInputElement>('.search input')).find(i => i.checkVisibility({ checkVisibilityCSS: true }))?.focus(); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    if (!deleted) return;
    const t = setTimeout(() => setDeleted(undefined), 6000);
    return () => clearTimeout(t);
  }, [deleted]);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  const space = view.startsWith('space:') ? view.slice(6) : '';
  const q = plain(query.trim());
  const home = view === 'home' && !q;
  const sorted = [...notes].sort((a, b) => b.date.localeCompare(a.date));
  const found = sorted.filter(n => q
    ? plain(`${n.title} ${n.body} ${n.space} ${n.kind}`).includes(q)
    : !space || n.space === space);
  const shown = view === 'recent' ? found.slice(0, 6) : found.filter(n => !kind || n.kind === kind);
  const title = q ? 'Résultats de recherche'
    : space || (view === 'all' ? 'Toutes les idées'
      : view === 'start' ? 'Commencer'
        : view === 'overview' ? 'Aperçu'
          : view === 'spaces' ? 'Mes espaces'
            : view === 'recent' ? 'Récemment ajoutés'
              : view === 'activity' ? 'Activité récente'
                : view === 'assistant' ? 'Assistant IA'
                  : view === 'pricing' ? 'Forfaits'
                    : view === 'settings' ? 'Paramètres' : 'Bonjour');
  const go = (v: View) => { setView(v); setQuery(''); setKind(''); setMenu(false); };

  const [newKind, setNewKind] = useState<Kind>('Idée');
  const week = [6, 5, 4, 3, 2, 1, 0].map(i => {
    const day = new Date(Date.now() - i * 864e5).toDateString();
    return notes.filter(n => new Date(n.date).toDateString() === day).length;
  });
  const percent = (k: Kind) => notes.length ? Math.round(notes.filter(n => n.kind === k).length * 100 / notes.length) : 0;
  const toggle = (id: string) => setNotes(list => list.map(x => x.id === id ? { ...x, done: !x.done } : x));
  const ideas = notes.filter(n => n.kind === 'Idée');
  const done = ideas.filter(n => n.done).length;
  const rate = ideas.length ? Math.round(done * 100 / ideas.length) : 0;
  const used = spaces.filter(s => notes.some(n => n.space === s.name));
  const close = () => { setNewKind('Idée'); setAdding(false); setEditing(undefined); setDraft(''); };
  const remove = (n: Note) => { setNotes(list => list.filter(x => x.id !== n.id)); setDeleted(n); };
  const restore = () => { if (deleted) setNotes(list => [deleted, ...list]); setDeleted(undefined); };
  const askAssistant = (prompt: string) => {
    const request = prompt.trim();
    if (!request) return;
    const attachmentText = assistantAttachments.length ? `\nPièces jointes : ${assistantAttachments.map(file => file.name).join(', ')}` : '';
    setAssistantMessages(previous => [...previous, { role: 'user', text: request + attachmentText }]);
    setAssistantAttachments([]);
    const unfinished = notes.filter(n => n.kind === 'Idée' && !n.done);
    const lower = request.toLowerCase();
    let reply = '';
    if (lower.includes('accompl') || lower.includes('avanc') || lower.includes('tâche')) {
      reply = unfinished.length
        ? `Commence par une seule idée : « ${unfinished[0].title} ». Transforme-la en prochaine étape concrète, fais-la, puis coche-la. Les autres idées peuvent attendre.`
        : 'Tu n’as pas d’idée à faire pour le moment. Ajoute une petite action concrète et donne-lui une première étape réalisable.';
    } else if (lower.includes('rang') || lower.includes('organis') || lower.includes('espac')) {
      const counts = spaces.map(s => ({ name: s.name, count: notes.filter(n => n.space === s.name).length }));
      reply = `Garde un seul objectif principal par espace. ${counts.map(c => `${c.name} contient ${c.count} élément${c.count > 1 ? 's' : ''}`).join(', ')}. Déplace les contenus dont le sujet a changé, puis utilise un nom d’espace court qui décrit clairement son rôle.`;
    } else if (lower.includes('idée') || lower.includes('inspir') || lower.includes('trouv')) {
      reply = 'Voici trois pistes adaptées à ton espace :\n\n1) Améliore une petite friction de ta semaine.\n\n2) Transforme une idée récente en première action de 15 minutes.\n\n3) Rassemble les contenus liés à un même objectif dans un espace précis.';
    } else {
      reply = 'Je peux t’aider à trouver des idées, à accomplir celles déjà enregistrées ou à les ranger par espace. Reformule ta demande en indiquant lequel de ces trois objectifs tu veux atteindre.';
    }
    setAssistantMessages(previous => [...previous, { role: 'assistant', text: reply }]);
    if (callOpen) speakReply(reply);
    setAssistantPrompt('');
  };
  const speakReply = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.rate = 1;
    const voices = speechSynthesis.getVoices();
    const preferred = voices.find(v => v.lang.startsWith('fr') && v.name.toLowerCase().includes(voiceName.toLowerCase()))
      || voices.find(v => v.lang.startsWith('fr'));
    if (preferred) utterance.voice = preferred;
    speechSynthesis.speak(utterance);
  };
  const stopCall = () => {
    callRecognition.current?.stop();
    callRecognition.current = undefined;
    setCallOpen(false);
    setCallMicMuted(false);
    setCallCameraEnabled(false);
    speechSynthesis.cancel();
  };
  const toggleCallMic = () => {
    setCallMicMuted(muted => !muted);
  };
  const toggleCallCamera = async () => {
    if (callCameraEnabled) {
      cameraStream.current?.getTracks().forEach(track => track.stop());
      cameraStream.current = undefined;
      setCallCameraEnabled(false);
      return;
    }
    try {
      cameraStream.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      setCallCameraEnabled(true);
      if (videoRef.current) videoRef.current.srcObject = cameraStream.current;
    } catch {
      setAssistantMessages(previous => [...previous, { role: 'assistant', text: 'La caméra n’a pas pu être activée pendant l’appel.' }]);
    }
  };
  const startCall = () => {
    setCallOpen(true);
    speakReply('Bonjour. Je suis prête à vous aider à trouver des idées, à accomplir vos projets ou à ranger vos contenus.');
    const SpeechRecognition = (window as typeof window & {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    }).SpeechRecognition || (window as typeof window & {
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    }).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = 'fr-FR';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = event => {
      const transcript = event.results[event.results.length - 1][0].transcript;
      askAssistant(transcript);
    };
    recognition.onend = () => {
      if (callOpen) recognition.start();
    };
    callRecognition.current = recognition;
    recognition.start();
  };
  const addFiles = (files: FileList | null) => {
    setAssistantAttachments(previous => [
      ...previous,
      ...Array.from(files || []).map(file => ({ name: file.name, type: file.type, url: URL.createObjectURL(file) })),
    ]);
    setAttachmentMenu(false);
  };
  const openCamera = async () => {
    setAttachmentMenu(false);
    setCameraOpen(true);
    try {
      cameraStream.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (videoRef.current) videoRef.current.srcObject = cameraStream.current;
    } catch {
      setCameraOpen(false);
      setAssistantMessages(previous => [...previous, { role: 'assistant', text: 'La caméra n’a pas pu être ouverte. Autorise son accès dans le navigateur puis réessaie.' }]);
    }
  };
  const closeCamera = () => {
    cameraStream.current?.getTracks().forEach(track => track.stop());
    cameraStream.current = undefined;
    setCameraOpen(false);
  };
  const takePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      if (!blob) return;
      const file = new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setAssistantAttachments(previous => [...previous, { name: file.name, type: file.type, url: URL.createObjectURL(file) }]);
      closeCamera();
    }, 'image/jpeg', .9);
  };
  const startVoice = () => {
    const SpeechRecognition = (window as typeof window & {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    }).SpeechRecognition || (window as typeof window & {
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    }).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAssistantMessages(previous => [...previous, { role: 'assistant', text: 'La reconnaissance vocale n’est pas disponible dans ce navigateur.' }]);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'fr-FR';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = event => setAssistantPrompt(event.results[0][0].transcript);
    recognition.onend = () => setVoiceEnabled(false);
    setVoiceEnabled(true);
    recognition.start();
  };
  const save = (n: Note) => {
    setNotes(list => editing ? list.map(x => x.id === n.id ? { ...x, ...n } : x) : [n, ...list]);
    if (!editing) go('home');
    close();
  };

  return (
    <div className="app">
      <Sidebar query={query} setQuery={setQuery} notes={notes} view={view} open={menu} go={go} />
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <main>
        <header>
          <button className="icon menu" aria-label="Ouvrir le menu" onClick={() => setMenu(true)}><Menu /></button>
          <div className="crumb">DropMind <span>/</span> <b>{q ? 'Recherche' : space || (view === 'all' ? 'Toutes les idées' : view === 'settings' ? 'Paramètres' : view === 'home' ? 'Accueil' : title)}</b></div>
          <label className="search top"><Search size={18} />
            <input type="search" aria-label="Rechercher" placeholder="Rechercher…" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          <button className="btn" aria-label="Ajouter une idée" onClick={() => setAdding(true)}><Plus size={18} /><span>Ajouter une idée</span></button>
        </header>

        {!home && <h1>{title}</h1>}
        {home && (
          <section className="hero">
            <p>Bonjour</p>
            <h1>Dépose ce que tu as <em>en tête</em>,{' '}<br />retrouve-le quand tu veux.</h1>
            <form className="capture" onSubmit={e => { e.preventDefault(); setAdding(true); }}>
              <span className="drop" />
              <input aria-label="Capturer une idée" placeholder="Une idée, une note, un lien…" value={draft} onChange={e => setDraft(e.target.value)} />
              <button className="btn" aria-label="Capturer"><ArrowRight size={18} /></button>
            </form>
          </section>
        )}
        {view === 'start' && (
          <section className="page-section">
            <p className="page-intro">Choisis le format qui correspond à ce que tu veux retenir.</p>
            <div className="trio">
              {([['Idée', 'Une idée', 'Avant qu’elle s’envole', Lightbulb], ['Note', 'Une note', 'Ce qu’il faut retenir', FileText], ['Lien', 'Un lien', 'À relire plus tard', Link2]] as const).map(([k, label, hint, Icon]) => (
                <button key={k} className="start" onClick={() => { setNewKind(k); setAdding(true); }}>
                  <span><Icon size={18} /></span><div><strong>{label}</strong><small>{hint}</small></div><Plus size={16} />
                </button>
              ))}
            </div>
          </section>
        )}
        {view === 'overview' && (
          <section className="page-section">
            <p className="page-intro">Un instantané de ton espace, mis à jour au fil de tes ajouts.</p>
            <div className="quad">
              <div className="card stat">
                <small>Idées accomplies</small><b>{rate} %</b>
                <div className="foot"><span className="ring" style={{ '--p': `${rate}%` } as React.CSSProperties} /><small>{done} sur {ideas.length}</small></div>
              </div>
              <div className="card stat">
                <small>Ajouts sur 7 jours</small><b>{week.reduce((a, c) => a + c, 0)}</b>
                <div className="bars">{week.map((c, d) => <i key={d} style={{ height: 4 + c * 32 / Math.max(1, ...week) }} />)}</div>
              </div>
              <div className="card stat">
                <small>Répartition</small><b>{notes.length}</b>
                <div className="split">{(['Idée', 'Note', 'Lien'] as const).map(k => <i key={k} style={{ flexGrow: percent(k) }} />)}</div>
                <small>{percent('Idée')} % idées · {percent('Lien')} % liens</small>
              </div>
              <div className="card stat">
                <small>Espaces actifs</small><b>{used.length}/{spaces.length}</b>
                <div className="pills">{spaces.map(s => <i key={s.name} style={{ background: used.includes(s) ? s.color : undefined }} />)}</div>
              </div>
            </div>
          </section>
        )}
        {view === 'pricing' && (
          <section className="pricing-page">
            <p className="page-intro">Choisis la formule adaptée à la façon dont tu veux utiliser DropMind.</p>
            <div className="billing-toggle seg" aria-label="Période de facturation">
              <button aria-pressed={billingPeriod === 'monthly'} onClick={() => setBillingPeriod('monthly')}>Mensuel</button>
              <button aria-pressed={billingPeriod === 'yearly'} onClick={() => setBillingPeriod('yearly')}>Annuel</button>
            </div>
            <div className="plan-grid">
              <article className="plan-card">
                <div className="plan-heading"><h2>Classic</h2><span>Forfait actuel</span></div>
                <p>La version déjà installée, gratuite pour toujours.</p>
                <strong className="plan-price">0 € <small>/ mois</small></strong>
                <button className="btn ghost" disabled>Version installée</button>
              </article>
              <article className="plan-card featured">
                <div className="plan-heading"><h2>Premium</h2><span>Recommandé</span></div>
                <p>Plus de puissance pour organiser et retrouver tes idées.</p>
                <strong className="plan-price">{billingPeriod === 'monthly' ? '4,99 €' : '49,99 €'} <small>/ {billingPeriod === 'monthly' ? 'mois' : 'an'}</small></strong>
                <p className="premium-coming">Fonctionnalités bientôt disponibles pour tous.</p>
              </article>
            </div>
            <div className="pricing-table card">
              <table>
                <thead><tr><th>Fonctionnalité</th><th>Classic · Gratuit</th><th>Premium</th></tr></thead>
                <tbody>
                  {([
                    ['Sauvegarder notes et liens', 'Oui', 'Oui'],
                    ['Organisation automatique', 'Limitée', 'Avancée'],
                    ['Recherche intelligente', 'Oui', 'Avancée'],
                    ['Assistant IA', 'Limitée', 'Plus complet'],
                    ['Gestion des projets', 'Oui', 'Oui'],
                    ['Synchronisation multi-appareils', 'À définir', 'Oui'],
                    ['Thèmes personnalisés', 'Non', 'Oui'],
                  ] as const).map(([feature, classic, premium]) => (
                    <tr key={feature}>
                      <td>{feature}</td>
                      <td data-label="Classic · Gratuit">{classic}</td>
                      <td data-label="Premium">{premium}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {view === 'assistant' && (
          <section className="assistant-page">
            <div className="assistant-hero card">
              <span className="assistant-icon"><Bot size={22} /></span>
              <div>
                <h2>Ton assistant personnel</h2>
                <p>Choisis un objectif ou écris une demande pour trouver une piste, avancer ou mieux ranger tes idées.</p>
              </div>
            </div>
            {assistantMessages.length > 0 && (
              <div className="assistant-chat" aria-live="polite">
                {assistantMessages.map((message, index) => (
                  <article key={index} className={`assistant-message ${message.role}`}>
                    <strong>{message.role === 'user' ? 'Vous' : 'Assistant IA'}</strong>
                    <p className="message-text">{message.text}</p>
                  </article>
                ))}
              </div>
            )}
            <div className="assistant-actions">
              {[
                ['Trouver des idées', 'Propose-moi des idées utiles pour cette semaine'],
                ['Accomplir mes idées', 'Aide-moi à accomplir mes idées'],
                ['Ranger mes idées', 'Aide-moi à organiser et ranger mes idées'],
              ].map(([label, prompt]) => (
                <button key={label} className="assistant-action card" onClick={() => { setAssistantPrompt(prompt); askAssistant(prompt); }}>
                  <strong>{label}</strong><span>{prompt}</span>
                </button>
              ))}
            </div>
            <form className="assistant-composer" onSubmit={e => { e.preventDefault(); askAssistant(assistantPrompt); }}>
              <label htmlFor="assistant-input">Ta demande</label>
              {assistantAttachments.length > 0 && (
                <div className="attachment-list">
                  {assistantAttachments.map((file, index) => <button type="button" key={`${file.name}-${index}`} onClick={() => setAssistantAttachments(files => files.filter((_, i) => i !== index))}>{file.name} ×</button>)}
                </div>
              )}
              <div className="chat-composer-row">
                <div className="attach-control">
                  <button className="attach-button" type="button" aria-label="Ajouter des pièces jointes" onClick={() => setAttachmentMenu(open => !open)}><Plus size={20} /></button>
                  {attachmentMenu && (
                    <div className="attachment-menu">
                      <label><FileText size={16} />Fichiers<input type="file" multiple onChange={e => addFiles(e.target.files)} /></label>
                      <label><Camera size={16} />Photos<input type="file" multiple accept="image/*" onChange={e => addFiles(e.target.files)} /></label>
                      <label><Video size={16} />Vidéos<input type="file" multiple accept="video/*" onChange={e => addFiles(e.target.files)} /></label>
                      <label><FolderOpen size={16} />Dossier<input type="file" multiple {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)} onChange={e => addFiles(e.target.files)} /></label>
                      <button type="button" onClick={openCamera}><Camera size={16} />Activer la caméra</button>
                    </div>
                  )}
                </div>
                <textarea id="assistant-input" value={assistantPrompt} onChange={e => setAssistantPrompt(e.target.value)} placeholder="Écris ou dicte ton message…" rows={2} />
                <button className={`voice-button${voiceEnabled ? ' active' : ''}`} type="button" aria-label={voiceEnabled ? 'Arrêt de la dictée' : 'Dicter un message'} onClick={startVoice}><Mic size={20} /></button>
                <button className="call-button" type="button" aria-label="Démarrer un appel vocal" onClick={startCall}><Phone size={20} /></button>
                <button className="btn send-button" type="submit" aria-label="Envoyer"><Send size={18} /></button>
              </div>
              <p className="composer-help">Photos, vidéos, fichiers et dossiers peuvent être ajoutés avec +.</p>
            </form>
            {cameraOpen && (
              <div className="camera-panel card">
                <video ref={videoRef} autoPlay playsInline muted />
                <div>
                  <button type="button" className="btn" onClick={takePhoto}>Prendre la photo</button>
                  <button type="button" className="icon" aria-label="Fermer la caméra" onClick={closeCamera}><X /></button>
                </div>
              </div>
            )}
            {callOpen && (
              <div className="voice-call card" role="dialog" aria-label="Appel avec l’assistant">
                <div className="voice-call-orb"><Bot size={34} /></div>
                {callCameraEnabled && <video className="call-camera" ref={videoRef} autoPlay playsInline muted />}
                <h2>Assistant IA</h2>
                <p>{voiceName} · Appel vocal</p>
                <div className="call-status"><span />Connecté</div>
                <div className="call-controls">
                  <button type="button" className={`call-control${callMicMuted ? ' muted' : ''}`} aria-label={callMicMuted ? 'Réactiver le micro' : 'Couper le micro'} onClick={toggleCallMic}>{callMicMuted ? <MicOff size={22} /> : <Mic size={22} />}</button>
                  <button type="button" className={`call-control${callCameraEnabled ? ' active' : ''}`} aria-label={callCameraEnabled ? 'Couper la caméra' : 'Activer la caméra'} onClick={toggleCallCamera}>{callCameraEnabled ? <CameraOff size={22} /> : <Camera size={22} />}</button>
                  <button type="button" className="call-end" aria-label="Raccrocher" onClick={stopCall}><PhoneOff size={22} /></button>
                </div>
              </div>
            )}
          </section>
        )}

        {view === 'settings' && !q ? (
          <div className="settings-page">
            <section className="card setting">
              <div><h3>Apparence</h3><p>Choisis le thème de ton espace.</p></div>
              <div className="seg">
                {(['light', 'dark'] as const).map(t => (
                  <button key={t} aria-pressed={theme === t} onClick={() => setTheme(t)}>
                    {t === 'light' ? <Sun size={16} /> : <Moon size={16} />}{t === 'light' ? 'Clair' : 'Sombre'}
                  </button>
                ))}
              </div>
            </section>
            <section className="card setting">
              <div><h3>Voix de l’assistant</h3><p>Choisis la voix utilisée pendant les appels vocaux.</p></div>
              <div className="seg">
                {(['Clara', 'Hugo', 'Camille'] as const).map(name => (
                  <button key={name} aria-pressed={voiceName === name} onClick={() => setVoiceName(name)}>{name}</button>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <>
            {(view === 'spaces' || home) && (
              <section className={home ? 'home-desktop-section' : 'page-section'}>
                {home ? <h2>Mes espaces</h2> : <p className="page-intro">Retrouve tes idées dans les espaces que tu utilises.</p>}
                <div className="spaces">
                  {spaces.map(s => {
                    const count = notes.filter(n => n.space === s.name).length;
                    return (
                      <button key={s.name} className="space" style={{ '--c': s.color } as React.CSSProperties} onClick={() => go(`space:${s.name}`)}>
                        <strong>{s.name}</strong><small>{count} élément{count > 1 ? 's' : ''}</small>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            {(view === 'recent' || view === 'all' || view === 'space:' || space || q || home) && (
              <section className={home ? 'home-desktop-section' : undefined}>
                {home && <h2>Récemment ajoutés</h2>}
                {!home && view !== 'recent' && (
                <div className="seg filters">
                  {(['', 'Idée', 'Note', 'Lien'] as const).map(k => (
                    <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{k || 'Tout'}</button>
                  ))}
                </div>
                )}
              <div className="grid">
                {shown.map(n => <NoteCard key={n.id} note={n} onToggle={() => toggle(n.id)} onEdit={() => setEditing(n)} onDelete={() => remove(n)} />)}
              </div>
              {!shown.length && <p className="sub">{q ? 'Aucun résultat. Essaie un autre mot.' : 'Rien ici pour le moment. Ajoute ta première idée.'}</p>}
            </section>
            )}
            {(view === 'activity' || home) && sorted.length > 0 && (
              <section className={home ? 'home-desktop-section' : 'page-section'}>
                {home ? <h2>Activité récente</h2> : <p className="page-intro">Les derniers changements apportés à ton espace.</p>}
                <div className="card table">
                  <table>
                    <thead><tr><th>Titre</th><th>Type</th><th>Espace</th><th>Ajouté le</th><th>Statut</th></tr></thead>
                    <tbody>{sorted.slice(0, 8).map(n => (
                      <tr key={n.id}>
                        <td>{n.title}</td><td>{n.kind}</td><td>{n.space}</td>
                        <td>{new Date(n.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</td>
                        <td>{n.kind === 'Idée' ? <span className={n.done ? 'tag ok' : 'tag'}>{n.done ? 'Accomplie' : 'À faire'}</span> : '—'}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>
      {(adding || editing) && <AddIdeaModal note={editing} defaultKind={newKind} defaultTitle={draft} defaultSpace={space || 'Projets'} onClose={close} onAdd={save} />}
      {deleted && <div className="toast" role="status">Idée supprimée<button onClick={restore}>Annuler</button></div>}
    </div>
  );
}
