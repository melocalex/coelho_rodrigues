import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { CONTACT_SUBJECTS, contactSubmissionSchema } from '../../../shared/contracts';
import { api, ApiError } from '../../app/api';
import { ExternalLink } from '../../ui/external-link';
import { useTitle } from '../../ui/use-title';
import { ContactFields, emptyContact } from './contact';
import { Choice, TextArea } from './fields';
import { Receipt } from './receipt';
import { errorsOf, focusFirstError, type Errors } from './validate';

type Subject = keyof typeof CONTACT_SUBJECTS;
const isSubject = (text: string): text is Subject => Object.hasOwn(CONTACT_SUBJECTS, text);

export function ContactPage() {
  useTitle('Fale conosco');
  const asked = useSearchParams()[0].get('assunto') ?? '';
  const [subject, setSubject] = useState<Subject | ''>(isSubject(asked) ? asked : '');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState(emptyContact);
  const [consent, setConsent] = useState(false);
  const [tried, setTried] = useState(false);
  const send = useMutation({ mutationFn: api.submit, gcTime: 0 });

  if (send.isSuccess) return <Receipt protocol={send.data.protocol} title="Mensagem recebida" next="Um voluntário responde por e-mail." />;

  const value = { kind: 'contato', subject, message, contact, consent };
  const errors: Errors = tried ? errorsOf(contactSubmissionSchema, value) : {};
  const submit = () => {
    setTried(true);
    const ready = contactSubmissionSchema.safeParse(value);
    if (ready.success) send.mutate(ready.data);
    else focusFirstError();
  };
  return (
    <div className="page narrow">
      <h1>Fale conosco</h1>
      <details className="notice">
        <summary>O que a equipe não faz</summary>
        <ul className="plain">
          <li>Pesquisa genealógica para outras pessoas.</li>
          <li>Origem ou significado de nomes e sobrenomes.</li>
          <li>Busca de pessoas ou de famílias.</li>
          <li>Entrega de dados sobre quem está no site.</li>
        </ul>
        <p>
          Quer aprender a pesquisar? Visite o <ExternalLink href="http://www.cbg.org.br/novo/">Colégio Brasileiro de Genealogia</ExternalLink>.
        </p>
      </details>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Choice legend="Qual é o assunto?" options={CONTACT_SUBJECTS} value={subject} onChange={setSubject} error={errors.subject} />
        <TextArea label="Sua mensagem" max={2000} value={message} onChange={setMessage} error={errors.message} />
        <ContactFields value={contact} onChange={setContact} consent={consent} onConsent={setConsent} consentText="Autorizo a ADVC a guardar estes dados para me responder." errors={errors} />
        {send.isError && (
          <p className="notice error" role="alert">
            {send.error instanceof ApiError ? send.error.message : 'O envio não saiu. Confira sua internet e tente de novo.'}
          </p>
        )}
        <div className="stepbar">
          <button type="submit" className="button" disabled={send.isPending}>
            {send.isPending ? 'Enviando…' : 'Enviar mensagem'}
          </button>
        </div>
      </form>
      <p className="hint">
        Prefere e-mail? Escreva para <a href="mailto:faleconosco@coelhorodrigues.ong.br">faleconosco@coelhorodrigues.ong.br</a>. Para incluir a família, <a href="mailto:parente@coelhorodrigues.ong.br">parente@coelhorodrigues.ong.br</a>. Para corrigir um dado, <a href="mailto:corrigir@coelhorodrigues.ong.br">corrigir@coelhorodrigues.ong.br</a>.
      </p>
    </div>
  );
}
