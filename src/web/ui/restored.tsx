import { useState } from 'react';
import { ExternalLink } from './external-link';

/**
 * Imagem antiga com duas versões: a melhorada, que abre primeiro, e a original (`nome-original.jpg`).
 * A melhoria mexe em luz, contraste, cor e nitidez; o retrato também perdeu a borda. Nada foi redesenhado.
 */
export function Restored({ name, alt, size }: { name: string; alt: string; size: [width: number, height: number] }) {
  const [original, setOriginal] = useState(false);
  const src = `/imagens/${name}${original ? '-original' : ''}.jpg`;
  return (
    <figure className="restored">
      <ExternalLink href={src}>
        <img src={src} alt={alt} {...(!original && { width: size[0], height: size[1] })} />
      </ExternalLink>
      <figcaption>
        <button type="button" className="linklike" onClick={() => setOriginal(!original)}>
          {original ? 'Ver versão melhorada' : 'Ver original'}
        </button>
      </figcaption>
    </figure>
  );
}
