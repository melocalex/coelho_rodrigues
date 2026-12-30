import { Restored } from '../../ui/restored';

/** Fotos dos livros, publicadas pela ADVC, pelo número do registro. */
const PHOTOS: Record<number, string> = { 2: 'batismo-1728', 3: 'batismo-1735' };

export function DocumentPhoto({ recordId, title }: { recordId: number; title: string }) {
  const name = PHOTOS[recordId];
  return name ? <Restored name={name} alt={`Foto do livro: ${title}`} /> : null;
}
