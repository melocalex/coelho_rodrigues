import { useState } from 'react';
import { ExternalLink } from './external-link';

/**
 * Imagem antiga com duas versões: a melhorada, que abre primeiro, e a original (`nome-original.jpg`).
 * A melhoria só mexe em luz, contraste e nitidez. Nada foi redesenhado.
 */
export function Restored({ name, alt }: { name: string; alt: string }) {
  const [original, setOriginal] = useState(false);
  const src = `/imagens/${name}${original ? '-original' : ''}.jpg`;
  return (
    <figure className="restored">
      <ExternalLink href={src}>
        <img src={src} alt={alt} />
      </ExternalLink>
      <figcaption>
        <button type="button" className="linklike" onClick={() => setOriginal(!original)}>
          {original ? 'Ver versão melhorada' : 'Ver original'}
        </button>
      </figcaption>
    </figure>
  );
}
