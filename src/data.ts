export type Kind = 'Idée' | 'Note' | 'Lien';
export type Note = { id: string; kind: Kind; title: string; body: string; space: string; date: string; done?: boolean };
export const spaces = [
  { name: 'Projets', color: '#7665E8' },
  { name: 'Études', color: '#3E9C8F' },
  { name: 'Inspiration', color: '#C9824A' },
  { name: 'Personnel', color: '#C45F86' },
];
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
export const seed: Note[] = [
  { id: '1', kind: 'Idée', title: 'Une appli de recettes anti-gaspi', body: 'On saisit ce qui reste dans le frigo, elle propose trois plats simples.', space: 'Projets', date: daysAgo(0) },
  { id: '2', kind: 'Lien', title: 'Guide de React', body: 'https://react.dev/learn', space: 'Études', date: daysAgo(1) },
  { id: '3', kind: 'Note', title: 'Plan de l’exposé', body: 'Introduction, deux exemples, puis les questions de la classe.', space: 'Études', date: daysAgo(2) },
  { id: '4', kind: 'Idée', title: 'Palette pour le portfolio', body: 'Beaucoup de blanc, un seul violet, des titres assez grands.', space: 'Inspiration', date: daysAgo(3) },
  { id: '5', kind: 'Note', title: 'Cadeau pour maman', body: 'Atelier poterie ou un beau carnet de voyage.', space: 'Personnel', date: daysAgo(5) },
];
