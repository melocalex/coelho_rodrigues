import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { LATE_DAYS, SUBMISSION_KINDS, SUBMISSION_STATUS, type InboxSummary, type SubmissionKind, type SubmissionStatus } from '../../../shared/contracts';
import { api, messageOf } from '../../app/api';
import { useDebounced } from '../../ui/use-debounced';
import { dayAndTime, isLate, waiting } from './dates';
import { STATUS } from './labels';
import { useInboxSummary } from './use-inbox-summary';

const isStatus = (text: string | null): text is SubmissionStatus => text !== null && Object.hasOwn(SUBMISSION_STATUS, text);
const isKind = (text: string | null): text is SubmissionKind => text !== null && Object.hasOwn(SUBMISSION_KINDS, text);

export function InboxPanel() {
  const [search, setSearch] = useSearchParams();
  const asked = { status: search.get('situacao'), kind: search.get('tipo') };
  const status: SubmissionStatus = isStatus(asked.status) ? asked.status : 'novo';
  const kind = isKind(asked.kind) ? asked.kind : undefined;
  const [text, setText] = useState('');
  const q = useDebounced(text.trim(), 250);
  const summary = useInboxSummary().data;
  const query = useInfiniteQuery({
    queryKey: ['inbox', 'lista', status, kind, q],
    queryFn: ({ pageParam }) => api.inbox({ status, kind, q, cursor: pageParam }),
    initialPageParam: '',
    getNextPageParam: (page) => page.next,
    staleTime: 0,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const filter = (next: { situacao?: string; tipo?: string }) => {
    const merged = { situacao: status, tipo: kind ?? '', ...next };
    setSearch(Object.fromEntries(Object.entries(merged).filter(([, value]) => value)), { replace: true });
  };
  return (
    <section>
      <h2>Envios dos formulários</h2>
      {summary && <Waiting summary={summary} />}
      <div className="field">
        <label htmlFor="achar">Achar um envio</label>
        <input id="achar" type="search" autoComplete="off" placeholder="Nome, e-mail ou protocolo" value={text} onChange={(event) => setText(event.target.value)} />
      </div>
      {q ? (
        <p className="hint">Resultado em todas as situações.</p>
      ) : (
        <fieldset className="segments">
          <legend className="sr-only">Situação</legend>
          {Object.entries(SUBMISSION_STATUS).map(([key, name]) => (
            <label key={key}>
              <input type="radio" name="situacao" checked={status === key} onChange={() => filter({ situacao: key })} />
              <span>
                {name}
                {summary && isStatus(key) ? ` (${summary.counts[key]})` : ''}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <ul className="chips" aria-label="Tipo de envio">
        {Object.entries({ '': 'Todos', ...SUBMISSION_KINDS }).map(([key, name]) => (
          <li key={key}>
            <button type="button" aria-pressed={(kind ?? '') === key} onClick={() => filter({ tipo: key })}>
              {name}
            </button>
          </li>
        ))}
      </ul>
      {kind && !q && (
        <p>
          <a href={`/v1/inbox/planilha?kind=${kind}`} download>
            Baixar planilha: {SUBMISSION_KINDS[kind]}
          </a>{' '}
          <small>Todas as situações, com contato. Guarde com cuidado.</small>
        </p>
      )}
      {query.isError && <p className="notice error">{messageOf(query.error)}</p>}
      {query.isSuccess && items.length === 0 && <p className="notice">Nenhum envio aqui.</p>}
      <ul className="inbox">
        {items.map((item) => (
          <li key={item.id}>
            <Link to={`/admin/envios/${item.id}`}>
              <b>{SUBMISSION_KINDS[item.kind]}</b>
              <strong>{item.name || 'Sem nome'}</strong>
              <span>{item.gist}</span>
              <small>
                {item.status === 'resolvido' ? (
                  dayAndTime(item.createdAt)
                ) : (
                  <span className={isLate(item.createdAt) ? 'late' : undefined}>{waiting(item.createdAt)}</span>
                )}
                {q && ` · ${STATUS[item.status]}`}
                {item.warnings > 0 && ' · datas a conferir'}
                {item.hasPhoto && ' · com foto'} · {item.protocol}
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

/** O que pede atenção agora. Cada quadro leva à fila daquele tipo. */
function Waiting({ summary: { kinds, late, counts } }: { summary: InboxSummary }) {
  if (counts.novo + counts.andamento === 0) return <p className="notice">Tudo em dia. Nenhum envio espera resposta.</p>;
  return (
    <>
      {late > 0 && (
        <p className="notice error">
          {late === 1 ? '1 envio espera' : `${late} envios esperam`} há {LATE_DAYS} dias ou mais. Comece por aqui: a lista abre pelo mais antigo.
        </p>
      )}
      <ul className="queue">
        {kinds.map(({ kind, count, oldest }) => (
          <li key={kind}>
            <Link to={`/admin?situacao=novo&tipo=${kind}`}>
              <b>{count}</b>
              <strong>{SUBMISSION_KINDS[kind]}</strong>
              <small className={isLate(oldest) ? 'late' : undefined}>O mais antigo {waiting(oldest)}</small>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
