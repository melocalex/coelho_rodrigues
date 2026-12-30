import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { CORRECTION_FIELDS, correctionSubmissionSchema, type PersonDetail } from '../../../shared/contracts';
import { api, ApiError } from '../../app/api';
import { PersonLink } from '../../ui/person';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { ContactFields, emptyContact } from './contact';
import { Choice, TextArea } from './fields';
import { Receipt } from './receipt';
import { errorsOf, focusFirstError, type Errors } from './validate';

type Field = keyof typeof CORRECTION_FIELDS;
const isField = (text: string): text is Field => Object.hasOwn(CORRECTION_FIELDS, text);

export function CorrectionPage() {
  useTitle('Corrigir uma informação');
  const id = Number(useParams().id);
  const query = useQuery({ queryKey: ['person', id], queryFn: () => api.person(id) });
  return <Loaded query={query}>{(person) => <CorrectionForm person={person} />}</Loaded>;
}

function CorrectionForm({ person }: { person: PersonDetail }) {
  const asked = useSearchParams()[0].get('campo') ?? '';
  const [field, setField] = useState<Field | ''>(isField(asked) ? asked : '');
  const [suggestion, setSuggestion] = useState('');
  const [source, setSource] = useState('');
  const [contact, setContact] = useState(emptyContact);
  const [consent, setConsent] = useState(false);
  const [tried, setTried] = useState(false);
  const send = useMutation({ mutationFn: api.submit, gcTime: 0 });
  const current = person.facts.find((fact) => fact.field === field);

  if (send.isSuccess)
    return <Receipt protocol={send.data.protocol} title="Obrigado pela correção" next="Um voluntário compara com as fontes antes de mudar a página." />;

  const value = { kind: 'correcao', personId: person.id, field, suggestion, source, contact, consent };
  const errors: Errors = tried ? errorsOf(correctionSubmissionSchema, value) : {};
  if (errors.field) errors.field = 'Escolha o que precisa mudar.';
  const submit = () => {
    setTried(true);
    const ready = correctionSubmissionSchema.safeParse(value);
    if (ready.success) send.mutate(ready.data);
    else focusFirstError();
  };
  return (
    <div className="page narrow">
      <h1>Corrigir ou completar</h1>
      <PersonLink person={person} />
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Choice legend="O que precisa mudar?" options={CORRECTION_FIELDS} value={field} onChange={setField} error={errors.field} />
        {current && (
          <p className="notice">
            Hoje o site diz: <strong>{[current.value, current.place].filter(Boolean).join(', ') || current.evidence.map((item) => item.value).join(' ou ')}</strong>
          </p>
        )}
        <TextArea label="Qual é a informação certa?" value={suggestion} onChange={setSuggestion} error={errors.suggestion} />
        <TextArea label="Como você sabe disso?" value={source} onChange={setSource} error={errors.source} hint="Certidão, livro, lápide, lembrança de família. Tudo ajuda." />
        <ContactFields value={contact} onChange={setContact} consent={consent} onConsent={setConsent} consentText="Autorizo a ADVC a guardar estes dados para conferir a correção." errors={errors} />
        {send.isError && (
          <p className="notice error" role="alert">
            {send.error instanceof ApiError ? send.error.message : 'O envio não saiu. Confira sua internet e tente de novo.'}
          </p>
        )}
        <div className="stepbar">
          <button type="submit" className="button" disabled={send.isPending}>
            {send.isPending ? 'Enviando…' : 'Enviar correção'}
          </button>
        </div>
      </form>
    </div>
  );
}
