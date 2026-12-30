import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ApiError } from '../app/api';

/** Carregando, erro e conteúdo, iguais em toda tela. */
export function Loaded<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) {
    const known = query.error instanceof ApiError;
    return (
      <div className="notice error" role="alert">
        <p>{known ? query.error.message : 'Não foi possível carregar. Confira sua internet.'}</p>
        {!known && (
          <button type="button" className="button quiet" onClick={() => void query.refetch()}>
            Tentar de novo
          </button>
        )}
      </div>
    );
  }
  return (
    <output className="loading">
      <span className="bone" />
      <span className="bone" />
      <span className="bone short" />
      <span className="sr-only">Carregando…</span>
    </output>
  );
}
