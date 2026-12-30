import { useInfiniteQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { SUBMISSION_KINDS, SUBMISSION_STATUS, type SubmissionStatus } from '../../../shared/contracts';
import { api, messageOf } from '../../app/api';

const isStatus = (text: string | null): text is SubmissionStatus => text !== null && Object.hasOwn(SUBMISSION_STATUS, text);
export const dayAndTime = (iso: string): string => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function InboxPanel() {
  const [search, setSearch] = useSearchParams();
  const asked = search.get('situacao');
  const status: SubmissionStatus = isStatus(asked) ? asked : 'novo';
  const query = useInfiniteQuery({
    queryKey: ['inbox', 'lista', status],
    queryFn: ({ pageParam }) => api.inbox(status, pageParam),
    initialPageParam: '',
    getNextPageParam: (page) => page.next,
    staleTime: 0,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const counts = query.data?.pages[0]?.counts;
  return (
    <section>
      <h2>Envios dos formulários</h2>
      <fieldset className="segments">
        <legend className="sr-only">Situação</legend>
        {Object.entries(SUBMISSION_STATUS).map(([key, name]) => (
          <label key={key}>
            <input type="radio" name="situacao" checked={status === key} onChange={() => setSearch({ situacao: key }, { replace: true })} />
            <span>
              {name}
              {counts && isStatus(key) ? ` (${counts[key]})` : ''}
            </span>
          </label>
        ))}
      </fieldset>
      {query.isError && <p className="notice error">{messageOf(query.error)}</p>}
      {query.isSuccess && items.length === 0 && <p className="notice">Nenhum envio aqui.</p>}
      <ul className="inbox">
        {items.map((item) => (
          <li key={item.id}>
            <Link to={`/admin/envios/${item.id}`}>
              <b>{SUBMISSION_KINDS[item.kind]}</b>
              <strong>{item.name || 'Sem nome'}</strong>
              <small>
                {dayAndTime(item.createdAt)} · {item.protocol}
              </small>
            </Link>
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <button type="button" className="button quiet" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          Mostrar mais
        </button>
      )}
    </section>
  );
}
