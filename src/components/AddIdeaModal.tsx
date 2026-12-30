import { FormEvent, useEffect, useRef } from 'react';
import { Kind, Note, spaces } from '../data';
type Props = { note?: Note; defaultTitle: string; defaultKind: Kind; defaultSpace: string; onClose: () => void; onAdd: (n: Note) => void };
export default function AddIdeaModal({ note, defaultKind, defaultTitle, defaultSpace, onClose, onAdd }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k)).trim();
    if (!get('title')) return;
    onAdd({ id: note?.id ?? String(Date.now()), title: get('title'), body: get('body'), kind: get('kind') as Kind, space: get('space'), date: note?.date ?? new Date().toISOString() });
  }
  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={submit}>
        <h2>{note ? 'Modifier l’idée' : 'Ajouter une idée'}</h2>
        <label>Titre<input name="title" defaultValue={note?.title ?? defaultTitle} required autoFocus pattern=".*\S.*" /></label>
        <label>Contenu ou lien<textarea name="body" defaultValue={note?.body} rows={4} /></label>
        <div className="row">
          <label>Type<select name="kind" defaultValue={note?.kind ?? defaultKind}><option>Idée</option><option>Note</option><option>Lien</option></select></label>
          <label>Espace<select name="space" defaultValue={note?.space ?? defaultSpace}>{spaces.map(s => <option key={s.name}>{s.name}</option>)}</select></label>
        </div>
        <div className="row end">
          <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn">{note ? 'Enregistrer les modifications' : 'Enregistrer l’idée'}</button>
        </div>
      </form>
    </dialog>
  );
}
