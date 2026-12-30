import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../app/api';
import { PersonLink } from '../../ui/person';
import { useDebounced } from '../../ui/use-debounced';

/** Busca da capa, com sugestões enquanto a pessoa digita. */
export function SearchBox() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const term = useDebounced(text.trim());
  const { data } = useQuery({
    queryKey: ['suggest', term],
    queryFn: () => api.search(term, 'nome', undefined, 5),
    enabled: term.length >= 2,
  });
  return (
    <search className="searchbox">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) void navigate(`/buscar?q=${encodeURIComponent(text.trim())}`);
        }}
      >
        <label htmlFor="busca-inicio" className="sr-only">
          Nome, apelido ou número
        </label>
        <input
          id="busca-inicio"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Nome de um avô, tia, bisavó…"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="button sun">
          Buscar
        </button>
      </form>
      {term.length >= 2 && data && (
        <ul className="options">
          {data.items.map((person) => (
            <li key={person.id}>
              <PersonLink person={person} />
            </li>
          ))}
          <li className="empty">
            {data.items.length === 0 && 'Ninguém com esse nome. '}
            <Link to={`/buscar?q=${encodeURIComponent(term)}`}>{data.items.length === 0 ? 'Ver outras formas de buscar' : 'Ver todos os resultados'}</Link>
          </li>
        </ul>
      )}
    </search>
  );
}
