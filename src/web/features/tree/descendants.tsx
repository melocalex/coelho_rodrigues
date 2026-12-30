import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { PersonSummary } from '../../../shared/contracts';
import { api } from '../../app/api';
import { PersonLink } from '../../ui/person';
import { Loaded } from '../../ui/states';

/** Lista que se abre por ramo. Cada nível só é buscado quando a pessoa toca para abrir. */
export function Descendants({ root }: { root: PersonSummary }) {
  return (
    <ul className="outline">
      <Branch person={root} startOpen />
    </ul>
  );
}

function Branch({ person, startOpen = false }: { person: PersonSummary; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const query = useQuery({ queryKey: ['children', person.id], queryFn: () => api.children(person.id), enabled: open && person.childCount > 0 });
  return (
    <li>
      <div className="branch">
        {person.childCount > 0 ? (
          <button type="button" aria-expanded={open} aria-label={`${open ? 'Fechar' : 'Abrir'} os filhos de ${person.name}`} onClick={() => setOpen(!open)}>
            <span aria-hidden="true">{open ? '−' : person.childCount}</span>
          </button>
        ) : (
          <span className="leaf" aria-hidden="true" />
        )}
        <PersonLink person={person} />
      </div>
      {open && person.childCount > 0 && (
        <Loaded query={query}>
          {({ items }) => (
            <ul className="outline">
              {items.map((child) => (
                <Branch key={child.id} person={child} />
              ))}
            </ul>
          )}
        </Loaded>
      )}
    </li>
  );
}
