import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { SUBMISSION_KINDS, type InboxDetail, type SubmissionStatus } from '../../../shared/contracts';
import { api, messageOf } from '../../app/api';
import { ExternalLink } from '../../ui/external-link';
import { Loaded } from '../../ui/states';
import { Choice, TextArea } from '../contribute/fields';
import { ConfirmButton } from './confirm-button';
import { dayAndTime, waiting } from './dates';
import { ACTIONS, STATUS } from './labels';
import { Study } from './study';

export function SubmissionPanel() {
  const id = useParams().id ?? '';
  const query = useQuery({ queryKey: ['inbox', 'envio', id], queryFn: () => api.submission(id), staleTime: 0 });
  return (
    <>
      <p>
        <Link to="/admin">Todos os envios</Link>
      </p>
      <Loaded query={query}>{(item) => <Detail key={item.id} item={item} />}</Loaded>
    </>
  );
}

/** O link do WhatsApp pede o número com o país. Sem código, vale o do Brasil. */
const whatsapp = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${phone.trim().startsWith('+') || digits.length > 11 ? digits : `55${digits}`}`;
};

function Detail({ item }: { item: InboxDetail }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [note, setNote] = useState(item.note);
  const [status, setStatus] = useState(item.status);
  const change = useMutation({ mutationFn: api.changeSubmission, onSuccess: () => client.invalidateQueries({ queryKey: ['inbox'] }) });
  const remove = useMutation({
    mutationFn: api.removeSubmission,
    onSuccess: async () => {
      await navigate('/admin');
      client.removeQueries({ queryKey: ['inbox', 'envio', item.id] });
      await client.invalidateQueries({ queryKey: ['inbox'] });
    },
  });
  const error = change.error ?? remove.error;
  const { name, email, phone } = item.contact;
  const greeting = `Olá, ${name}! Aqui é da ADVC, sobre o seu envio ${item.protocol} (${SUBMISSION_KINDS[item.kind].toLowerCase()}). `;
  // A escolha aparece na hora; se o servidor recusar, volta à situação gravada.
  const choose = (next: SubmissionStatus) => {
    setStatus(next);
    change.mutate({ id: item.id, status: next }, { onError: () => setStatus(item.status) });
  };
  return (
    <article className="submission">
      <h2>
        {SUBMISSION_KINDS[item.kind]}: {name || 'sem nome'}
      </h2>
      <p className="hint">
        {dayAndTime(item.createdAt)}
        {item.status !== 'resolvido' && ` · ${waiting(item.createdAt)}`} · {item.protocol}
      </p>
      <Study item={item} />
      <p className="actions">
        {email && (
          <a className="button" href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Seu envio ${item.protocol} à ADVC`)}&body=${encodeURIComponent(greeting)}`}>
            Responder por e-mail
          </a>
        )}
        {phone && (
          <ExternalLink className="button quiet" href={`${whatsapp(phone)}?text=${encodeURIComponent(greeting)}`}>
            WhatsApp
          </ExternalLink>
        )}
      </p>
      <dl>
        <Line label="E-mail" value={email} />
        <Line label="Telefone" value={phone} />
      </dl>
      {item.hasPhoto && (
        <ExternalLink href={`/v1/inbox/${item.id}/photo`}>
          <img src={`/v1/inbox/${item.id}/photo`} alt={`Foto enviada por ${name}`} />
        </ExternalLink>
      )}
      <Choice legend="Situação" options={STATUS} value={status} onChange={choose} />
      <TextArea label="Anotação dos voluntários" hint="Só aparece no painel." max={2000} value={note} onChange={setNote} />
      <p className="actions">
        <button type="button" className="button quiet" disabled={change.isPending || note === item.note} onClick={() => change.mutate({ id: item.id, note })}>
          Salvar anotação
        </button>
        <ConfirmButton label="Apagar envio" confirm="Apagar de vez, com contato e foto" onConfirm={() => remove.mutate(item.id)} />
      </p>
      {error && (
        <p className="notice error" role="alert">
          {messageOf(error)}
        </p>
      )}
      {item.history.length > 0 && (
        <>
          <h3>O que já foi feito</h3>
          <ul className="log">
            {item.history.map(({ id, action, createdAt }) => (
              <li key={id}>
                <time dateTime={createdAt}>{dayAndTime(createdAt)}</time>
                <span>{ACTIONS[action]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {item.next && (
        <Link className="button" to={`/admin/envios/${item.next}`}>
          Próximo envio
        </Link>
      )}
    </article>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
