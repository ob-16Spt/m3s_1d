import { BarChart3, Bot, Clock3, CreditCard, FolderOpen, Home, Library, PlusCircle, Search, Settings } from 'lucide-react';
import { Note, spaces } from '../data';
export type View = 'home' | 'start' | 'overview' | 'spaces' | 'recent' | 'activity' | 'assistant' | 'pricing' | 'all' | 'settings' | `space:${string}`;
type Props = { query: string; setQuery: (q: string) => void; notes: Note[]; view: View; open: boolean; go: (v: View) => void };
export default function Sidebar({ query, setQuery, notes, view, open, go }: Props) {
  const item = (id: View, label: string, icon: JSX.Element, count?: number) => (
    <button key={id} className="nav" aria-current={view === id ? 'page' : undefined} onClick={() => go(id)}>{icon}{label}{count !== undefined && <small>{count}</small>}</button>
  );
  return (
    <aside className={open ? 'sidebar open' : 'sidebar'}>
      <div className="logo"><span className="drop" />DropMind</div>
      <label className="search side"><Search size={16} />
        <input type="search" aria-label="Rechercher" placeholder="Rechercher…" value={query} onChange={e => setQuery(e.target.value)} />
        <kbd>Ctrl K</kbd>
      </label>
      <nav>
        {item('home', 'Accueil', <Home size={18} />)}
        {item('start', 'Commencer', <PlusCircle size={18} />)}
        {item('overview', 'Aperçu', <BarChart3 size={18} />)}
        {item('spaces', 'Mes espaces', <FolderOpen size={18} />)}
        {item('recent', 'Récemment ajoutés', <Clock3 size={18} />)}
        {item('activity', 'Activité récente', <Library size={18} />)}
        {item('all', 'Toutes les idées', <Library size={18} />, notes.length)}
        {item('assistant', 'Assistant IA', <Bot size={18} />)}
        {item('pricing', 'Forfaits', <CreditCard size={18} />)}
        <p>Mes espaces</p>
        {spaces.map(s => item(`space:${s.name}`, s.name, <span className="dot" style={{ background: s.color }} />, notes.filter(n => n.space === s.name).length))}
      </nav>
      {item('settings', 'Paramètres', <Settings size={18} />)}
    </aside>
  );
}
