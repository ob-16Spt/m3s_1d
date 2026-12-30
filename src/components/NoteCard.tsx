import { FileText, Lightbulb, Link2, Pencil, Trash2 } from 'lucide-react';
import { Note, spaces } from '../data';
const icons = { 'Idée': Lightbulb, 'Note': FileText, 'Lien': Link2 };
export default function NoteCard({ note, onToggle, onEdit, onDelete }: { note: Note; onToggle: () => void; onEdit: () => void; onDelete: () => void }) {
  const Icon = icons[note.kind];
  const color = spaces.find(s => s.name === note.space)?.color;
  const isUrl = note.kind === 'Lien' && /^https?:\/\//.test(note.body);
  return (
    <article className={note.done ? 'card done' : 'card'}>
      <div className="meta">
        <span className="badge" style={{ '--c': color } as React.CSSProperties}><Icon size={16} /></span>{note.kind}
        <button className="icon" aria-label={`Modifier « ${note.title} »`} onClick={onEdit}><Pencil size={15} /></button>
        <button className="icon" aria-label={`Supprimer « ${note.title} »`} onClick={onDelete}><Trash2 size={15} /></button>
      </div>
      <h3>{note.title}</h3>
      {note.kind === 'Idée' && <label className="check"><input type="checkbox" checked={!!note.done} onChange={onToggle} />Accomplie</label>}
      <p>{isUrl ? <a href={note.body} target="_blank" rel="noreferrer">{note.body}</a> : note.body}</p>
      <footer><span className="dot" style={{ background: color }} />{note.space}
        <time>{new Date(note.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</time>
      </footer>
    </article>
  );
}
