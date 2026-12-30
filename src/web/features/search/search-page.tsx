import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { SEARCH_FIELDS } from '../../../shared/contracts';
import { api } from '../../app/api';
import { PersonLink } from '../../ui/person';
import { Loaded } from '../../ui/states';
import { useDebounced } from '../../ui/use-debounced';
import { useTitle } from '../../ui/use-title';

const HINTS: Record<string, string> = {
  nome: 'Acentos não fazem diferença. O número antigo da pessoa também funciona.',
  inicio: 'Só nomes que começam assim. Exemplo: Valério Coelho.',
  notas: 'Procura uma palavra na história de cada pessoa. Exemplo: fazenda.',
  lugar: 'Procura no lugar de nascimento e de falecimento.',
  profissao: 'Exemplos: tropeiro, professora, padre, freira.',
  familysearch: 'Digite o código completo, como LJRP-L7R.',
};

export function SearchPage() {
  useTitle('Buscar');
  const [params, setParams] = useSearchParams();
  const [field, setField] = useState(params.get('campo') ?? 'nome');
  const [text, setText] = useState(params.get('q') ?? '');
  const term = useDebounced(text.trim());

  // O endereço acompanha a busca, para o botão Voltar e o link compartilhado funcionarem.
  useEffect(() => {
    setParams({ ...(term ? { q: term } : {}), ...(field === 'nome' ? {} : { campo: field }) }, { replace: true });
  }, [term, field, setParams]);

  const query = useInfiniteQuery({
    queryKey: ['search', field, term],
    queryFn: ({ pageParam }) => api.search(term, field, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: term.length > 0,
  });

  return (
    <div className="page">
      <h1>Buscar no acervo</h1>
      <div className="field">
        <label htmlFor="busca">O que você procura?</label>
        <input id="busca" type="search" autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} aria-describedby="busca-dica" />
        <p className="hint" id="busca-dica">
          {HINTS[field]}
        </p>
      </div>
      <fieldset className="segments">
        <legend className="sr-only">Buscar por</legend>
        {Object.entries(SEARCH_FIELDS).map(([key, label]) => (
          <label key={key}>
            <input
              type="radio"
              name="campo"
              checked={field === key}
              onChange={() => setField(key)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      {term.length > 0 && (
        <Loaded query={query}>
          {({ pages }) => {
            const people = pages.flatMap((page) => page.items);
            if (people.length === 0) return <NoResults term={term} />;
            return (
              <>
                <ul className="people two">
                  {people.map((person) => (
                    <li key={person.id}>
                      <PersonLink person={person} />
                    </li>
                  ))}
                </ul>
                {query.hasNextPage && (
                  <button type="button" className="button quiet" onClick={() => void query.fetchNextPage()}>
                    Mostrar mais
                  </button>
                )}
              </>
            );
          }}
        </Loaded>
      )}
    </div>
  );
}

function NoResults({ term }: { term: string }) {
  return (
    <div className="notice">
      <p>
        <strong>Ninguém encontrado para “{term}”.</strong>
      </p>
      <ul className="plain">
        <li>Tente só o primeiro nome e um sobrenome.</li>
        <li>Nomes antigos mudam de grafia: Ana e Anna, Inácio e Ignácio.</li>
        <li>
          Procure um avô ou bisavô, ou <Link to="/participar/familia">inclua sua família</Link>.
        </li>
      </ul>
    </div>
  );
}
