import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { api, messageOf } from '../../app/api';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { TextField } from '../contribute/fields';

export function AdminPage() {
  useTitle('Painel');
  const query = useQuery({ queryKey: ['session'], queryFn: api.session, staleTime: 0 });
  return (
    <div className="page admin">
      <h1>Painel</h1>
      <Loaded query={query}>{({ volunteer }) => (volunteer ? <Inside /> : <Enter />)}</Loaded>
    </div>
  );
}

function Enter() {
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
  const inbox = useQuery({ queryKey: ['inbox', 'novo'], queryFn: () => api.inbox('novo'), staleTime: 0 });
  const leave = useMutation({
    mutationFn: api.leave,
    onSuccess: () => {
      // Os envios têm dados de contato: não ficam na memória depois da saída.
      client.removeQueries({ queryKey: ['inbox'] });
      return client.invalidateQueries();
    },
  });
  const fresh = inbox.data?.counts.novo ?? 0;
  return (
    <>
      <nav className="admin-nav" aria-label="Painel">
        <NavLink to="/admin" end>
          Envios{fresh > 0 && <b>{fresh}<span className="sr-only"> novos</span></b>}
        </NavLink>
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
