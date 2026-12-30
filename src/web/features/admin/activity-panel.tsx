import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { isSectionId, sectionOf } from '../../../shared/texts';
import { api, messageOf } from '../../app/api';
import { dayAndTime } from './dates';
import { ACTIONS } from './labels';

export function ActivityPanel() {
  const query = useInfiniteQuery({
    queryKey: ['inbox', 'historico'],
    queryFn: ({ pageParam }) => api.activity(pageParam),
    initialPageParam: 0,
    getNextPageParam: (page) => page.next,
    staleTime: 0,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section>
      <h2>Histórico</h2>
      <p className="hint">O que mudou e quando. Todos usam a mesma chave, então o site não sabe quem mudou.</p>
      {query.isError && <p className="notice error">{messageOf(query.error)}</p>}
      {query.isSuccess && items.length === 0 && <p className="notice">Nada mudou ainda.</p>}
      <ul className="log">
        {items.map(({ id, action, subject, submissionId, createdAt }) => (
          <li key={id}>
            <time dateTime={createdAt}>{dayAndTime(createdAt)}</time>
            <span>
              {ACTIONS[action]}: {submissionId ? <Link to={`/admin/envios/${submissionId}`}>{subject}</Link> : isSectionId(subject) ? sectionOf(subject).title : subject}
            </span>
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
