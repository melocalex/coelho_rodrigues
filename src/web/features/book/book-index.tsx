import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { bookIndex, DEFAULT_TEXTS } from '../../../shared/texts';
import { api } from '../../app/api';
import { useChapter } from '../../app/stored';
import { ChapterList } from './chapter-list';

/** O índice do livro na capa, como no site original. Vem sem o texto, para a capa abrir rápido. */
export function BookIndex() {
  const { data } = useQuery({ queryKey: ['book', 'index'], queryFn: api.bookIndex, placeholderData: bookIndex(DEFAULT_TEXTS.livro.items) });
  const last = useChapter();
  const items = data?.items ?? [];
  const current = last ? items[last - 1] : undefined;
  return (
    <section className="page book-index">
      <h2>Genealogia de Valério Coelho Rodrigues</h2>
      <p>O livro do grupo de pesquisa da família, capítulo por capítulo.</p>
      <ChapterList chapters={items} />
      <p className="actions">
        {current && (
          <Link className="button" to={`/livro/${last}`}>
            Continuar no capítulo {last}
          </Link>
        )}
        <Link className={current ? 'button quiet' : 'button'} to="/livro">
          Procurar no livro
        </Link>
      </p>
    </section>
  );
}
