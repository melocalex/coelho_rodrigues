import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { api, messageOf } from '../../app/api';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { TextField } from '../contribute/fields';
import { useInboxSummary } from './use-inbox-summary';

export function AdminPage() {
  const query = useQuery({ queryKey: ['session'], queryFn: api.session, staleTime: 0 });
  return (
    <div className="page admin">
      <h1>Painel</h1>
      <Loaded query={query}>{({ volunteer }) => (volunteer ? <Inside /> : <Enter />)}</Loaded>
    </div>
  );
}

function Enter() {
  useTitle('Painel');
  const client = useQueryClient();
  const [key, setKey] = useState('');
  const enter = useMutation({ mutationFn: api.enter, gcTime: 0, onSuccess: () => client.invalidateQueries() });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        enter.mutate(key);
      }}
    >
      <TextField label="Chave dos voluntários" type="password" autoComplete="current-password" value={key} onChange={setKey} error={enter.error ? messageOf(enter.error) : undefined} hint="Quem instalou o site tem a chave." />
      <button type="submit" className="button" disabled={enter.isPending}>
        Entrar
      </button>
    </form>
  );
}

function Inside() {
  const client = useQueryClient();
  const summary = useInboxSummary().data;
  const leave = useMutation({
    mutationFn: api.leave,
    onSuccess: () => {
      // Os envios têm dados de contato: não ficam na memória depois da saída.
      client.removeQueries({ queryKey: ['inbox'] });
      return client.invalidateQueries();
    },
  });
  const fresh = summary?.counts.novo ?? 0;
  useTitle(fresh > 0 ? `(${fresh}) Painel` : 'Painel');
  return (
    <>
      <nav className="admin-nav" aria-label="Painel">
        <NavLink to="/admin" end>
          Envios{fresh > 0 && <b>{fresh}<span className="sr-only"> novos</span></b>}
        </NavLink>
        <NavLink to="/admin/historico">Histórico</NavLink>
        <NavLink to="/admin/auditoria">Auditoria</NavLink>
        <NavLink to="/admin/arquivos">Arquivos</NavLink>
        <NavLink to="/admin/textos">Textos</NavLink>
        <button type="button" className="linklike" onClick={() => leave.mutate()}>
          Sair
        </button>
      </nav>
      <Outlet />
    </>
  );
}
