import { useState } from 'react';
import { Link } from 'react-router';
import type { PersonDetail } from '../../../shared/contracts';
import { ExternalLink } from '../../ui/external-link';

/** O mapa do Google só carrega depois do toque: antes disso, nada é enviado a ele. */
export function PlaceMap({ facts }: { facts: PersonDetail['facts'] }) {
  const places = [...new Set(facts.flatMap((fact) => fact.place ?? []))];
  const [shown, setShown] = useState<string | null>(null);
  if (places.length === 0) return null;
  return (
    <section>
      <h2>Lugares</h2>
      <ul className="chips">
        {places.map((place) => (
          <li key={place}>
            <button type="button" aria-pressed={shown === place} onClick={() => setShown(place)}>
              {place.split(', ').slice(0, 2).join(', ')}
            </button>
          </li>
        ))}
      </ul>
      {shown ? (
        <>
          {/* O mapa vem de outra origem, a do Google: `allow-same-origin` não dá acesso a este site. */}
          {/* oxlint-disable-next-line react/iframe-missing-sandbox */}
          <iframe className="map" title={`Mapa de ${shown}`} src={`https://maps.google.com/maps?q=${encodeURIComponent(shown)}&output=embed`} sandbox="allow-scripts allow-same-origin allow-popups" loading="lazy" referrerPolicy="no-referrer" />
          <p className="actions">
            <ExternalLink href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shown)}`}>Abrir no Google Maps</ExternalLink>
            <Link to={`/buscar?campo=lugar&q=${encodeURIComponent(shown)}`}>Quem mais é daqui?</Link>
          </p>
        </>
      ) : (
        <p className="hint">Toque em um lugar para abrir o mapa do Google.</p>
      )}
    </section>
  );
}
