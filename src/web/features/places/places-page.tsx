import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../app/api';
import { Loaded } from '../../ui/states';
import { useDebounced } from '../../ui/use-debounced';
import { useTitle } from '../../ui/use-title';

export function PlacesPage() {
  useTitle('Locais');
  const [text, setText] = useState('');
  const term = useDebounced(text.trim(), 120);
  // A lista anterior fica na tela enquanto a nova chega: nada pisca durante a digitação.
  const query = useQuery({ queryKey: ['places', term], queryFn: () => api.places(term), placeholderData: keepPreviousData });
  return (
    <div className="page">
      <h1>Locais</h1>
      <p className="lead">Escolha um lugar para ver quem nasceu ou faleceu ali.</p>
      <div className="field">
        <label htmlFor="lugar">Cidade, fazenda ou estado</label>
        <input id="lugar" type="search" autoComplete="off" placeholder="Exemplo: Oeiras" value={text} onChange={(event) => setText(event.target.value)} />
      </div>
      <Loaded query={query}>
        {({ items, total }) =>
          items.length === 0 ? (
            <p className="notice">Nenhum lugar com esse nome. Tente só o nome da cidade.</p>
          ) : (
            <>
              <ul className="places">
                {items.map((place) => {
                  const [first, ...rest] = place.name.split(', ');
                  return (
                    <li key={place.name}>
                      <Link to={`/buscar?campo=lugar&q=${encodeURIComponent(place.name)}`}>
                        <span>
                          <strong>{first}</strong>
                          <small>{rest.join(', ')}</small>
                        </span>
                        <b>
                          {place.people}
                          <span className="sr-only"> pessoas</span>
                        </b>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {total > items.length && <p className="hint">Há mais {total - items.length} lugares. Digite para achar.</p>}
            </>
          )
        }
      </Loaded>
    </div>
  );
}
