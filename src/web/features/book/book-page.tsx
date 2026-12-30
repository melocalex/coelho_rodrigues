import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { normalize } from '../../../shared/text';
import { bookIndex, paragraphs, type Texts } from '../../../shared/texts';
import { api } from '../../app/api';
import { Loaded } from '../../ui/states';
import { useDebounced } from '../../ui/use-debounced';
import { useTitle } from '../../ui/use-title';
import { ChapterList } from './chapter-list';

const HITS = 30;

export function BookPage() {
  useTitle('Livro da genealogia');
  const query = useQuery({ queryKey: ['book', 'full'], queryFn: api.book });
  const [text, setText] = useState('');
  const term = normalize(useDebounced(text.trim(), 120));
  return (
    <div className="page">
      <h1>Genealogia de Valério Coelho Rodrigues</h1>
      <Loaded query={query}>
        {({ fields, items }) => (
          <>
            <p className="lead">{fields.abertura}</p>
            <div className="field">
              <label htmlFor="no-livro">Procurar no livro</label>
              <input id="no-livro" type="search" autoComplete="off" placeholder="Exemplo: Paulistana" value={text} onChange={(event) => setText(event.target.value)} />
            </div>
            {term.length > 2 ? <Hits chapters={items} term={term} /> : <ChapterList chapters={bookIndex(items).items} />}
          </>
        )}
      </Loaded>
    </div>
  );
}

function Hits({ chapters, term }: { chapters: Texts['livro']['items']; term: string }) {
  const hits = chapters.flatMap(({ titulo, resumo, texto }, i) =>
    [titulo, resumo, ...paragraphs(texto)].flatMap((part, at) => (normalize(part).includes(term) ? [{ key: `${i}-${at}`, to: `/livro/${i + 1}`, titulo, part }] : [])),
  );
  if (hits.length === 0) return <p className="notice">Nada no livro com essas palavras.</p>;
  return (
    <>
      <p className="hint">{hits.length === 1 ? '1 trecho' : `${hits.length} trechos`}</p>
      <ul className="menu hits">
        {hits.slice(0, HITS).map(({ key, to, titulo, part }) => (
          <li key={key}>
            <Link to={to}>
              <strong>{titulo}</strong>
              <small>{excerpt(part, term)}</small>
            </Link>
          </li>
        ))}
      </ul>
      {hits.length > HITS && <p className="hint">Estes são os {HITS} primeiros. Escreva mais uma palavra.</p>}
    </>
  );
}

/** O trecho em volta da palavra. A posição é aproximada: tirar acentos quase nunca muda o tamanho. */
function excerpt(part: string, term: string): string {
  const at = normalize(part).indexOf(term);
  const start = Math.max(0, at - 70);
  const end = at + term.length + 110;
  return `${start > 0 ? '…' : ''}${part.slice(start, end)}${end < part.length ? '…' : ''}`;
}
