import { Restored } from '../../ui/restored';

/** Fotos dos livros, publicadas pela ADVC, pelo número do registro. */
const PHOTOS: Record<number, { name: string; size: [number, number] }> = {
  2: { name: 'batismo-1728', size: [1168, 652] },
  3: { name: 'batismo-1735', size: [1244, 508] },
};

export function DocumentPhoto({ recordId, title }: { recordId: number; title: string }) {
  const photo = PHOTOS[recordId];
  return photo ? <Restored {...photo} alt={`Foto do livro: ${title}`} /> : null;
}
