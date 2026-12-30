import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../app/api';
import { Loaded } from '../../ui/states';
import { useDebounced } from '../../ui/use-debounced';
import { useTitle } from '../../ui/use-title';

export function RecordsPage() {
  useTitle('Registros antigos');
  const [text, setText] = useState('');
  const [place, setPlace] = useState('');
  const term = useDebounced(text.trim());
  const query = useInfiniteQuery({
    queryKey: ['records', term, place],
    queryFn: ({ pageParam }) => api.records(term, place, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    placeholderData: (previous) => previous,
  });
  return (
    <div className="page">
      <h1>Registros antigos</h1>
      <p className="lead">Batismos e listas de moradores, transcritos palavra por palavra. A busca lê o texto inteiro, inclusive nomes de padrinhos e de pessoas escravizadas.</p>
      <div className="pair">
        <div className="field">
          <label htmlFor="registro-busca">Palavra ou nome</label>
          <input id="registro-busca" type="search" value={text} placeholder="Exemplo: Theodozia" onChange={(event) => setText(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="registro-lugar">Lugar</label>
          <select id="registro-lugar" value={place} onChange={(event) => setPlace(event.target.value)}>
            <option value="">Todos os lugares</option>
            {query.data?.pages[0]?.places.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
      </div>
      <Loaded query={query}>
        {({ pages }) => {
          const items = pages.flatMap((page) => page.items);
          if (items.length === 0) return <p className="notice">Nenhum registro com essas palavras. A grafia antiga varia: tente “Roiz” para Rodrigues ou “Dionizio” para Dionísio.</p>;
          return (
            <ul className="record-list">
              {items.map((record) => (
                <li key={record.id}>
                  <Link to={`/registros/${record.id}`}>
                    <b>{record.year}</b>
                    <span>
                      <strong>{record.title}</strong>
                      <small>{record.place}</small>
                      {record.excerpt ? <q>{record.excerpt}</q> : <span>{record.summary}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          );
        }}
      </Loaded>
      {query.hasNextPage && (
        <button type="button" className="button quiet" onClick={() => void query.fetchNextPage()}>
          Mostrar mais
        </button>
      )}
    </div>
  );
}
