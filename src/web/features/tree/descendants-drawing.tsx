import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import type { PersonSummary } from '../../../shared/contracts';
import { api } from '../../app/api';
import { Drawing } from './drawing';
import type { TreeNode } from './tree-layout';

/** Começa com uma geração. Cada toque busca e abre mais um galho. */
export function DescendantsDrawing({ root }: { root: PersonSummary }) {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set([root.id]));
  const ids = [...open];
  const queries = useQueries({ queries: ids.map((id) => ({ queryKey: ['children', id], queryFn: () => api.children(id) })) });
  const childrenOf = new Map(ids.map((id, i) => [id, queries[i]?.data?.items ?? []]));

  const grow = (person: PersonSummary, path: number[]): TreeNode => ({
    person,
    // Primos que se casam aparecem em dois galhos; `path` impede que um laço de dados trave a tela.
    children: path.includes(person.id) ? [] : (childrenOf.get(person.id) ?? []).map((child) => grow(child, [...path, person.id])),
  });
  const toggle = ({ id }: PersonSummary) => setOpen(open.has(id) ? new Set(ids.filter((item) => item !== id)) : new Set([...ids, id]));
  return (
    <>
      <Drawing root={grow(root, [])} open={open} onToggle={toggle} />
      {queries.some((query) => query.isError) && <p className="notice error">Um galho não carregou. Feche e abra de novo.</p>}
    </>
  );
}
