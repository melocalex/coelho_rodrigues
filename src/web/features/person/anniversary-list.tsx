import type { Anniversary } from '../../../shared/contracts';
import { ExternalLink } from '../../ui/external-link';
import { PersonLink } from '../../ui/person';

/** Quem ainda não está neste acervo abre a ficha no site da ADVC. */
export function AnniversaryList({ items, when }: { items: Anniversary[]; when: (item: Anniversary) => string }) {
  return (
    <ul className="people two">
      {items.map((item) => (
        <li key={`${item.id}-${item.kind}`}>
          {item.person ? (
            <PersonLink person={item.person} label={when(item)} />
          ) : (
            <ExternalLink className="person" href={`https://www.coelhorodrigues.ong.br/familia.asp?numPessoa=${item.id}`}>
              <span className="person-text">
                <small>{when(item)}</small>
                <strong>{item.name}</strong>
                <small>{item.lifespan}. Ficha no site da ADVC</small>
              </span>
            </ExternalLink>
          )}
        </li>
      ))}
    </ul>
  );
}
