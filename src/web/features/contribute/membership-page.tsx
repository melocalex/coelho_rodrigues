import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { membershipSubmissionSchema, type PersonSummary } from '../../../shared/contracts';
import { api, ApiError } from '../../app/api';
import { PersonPicker } from '../../ui/person-picker';
import { useTitle } from '../../ui/use-title';
import { ContactFields, emptyContact } from './contact';
import { TextArea, TextField } from './fields';
import { Receipt } from './receipt';
import { errorsOf, focusFirstError, type Errors } from './validate';

export function MembershipPage() {
  useTitle('Associar-se à ADVC');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [relative, setRelative] = useState<PersonSummary | null>(null);
  const [family, setFamily] = useState('');
  const [contact, setContact] = useState(emptyContact);
  const [consent, setConsent] = useState(false);
  const [tried, setTried] = useState(false);
  const send = useMutation({ mutationFn: api.submit, gcTime: 0 });

  if (send.isSuccess)
    return <Receipt protocol={send.data.protocol} title="Pedido recebido" next="A ADVC responde por e-mail e explica a mensalidade. Nenhum pagamento é feito por aqui." />;

  const value = { kind: 'associacao', city, state, family, relatedPersonId: relative?.id ?? null, contact, consent };
  const errors: Errors = tried ? errorsOf(membershipSubmissionSchema, value) : {};
  const submit = () => {
    setTried(true);
    const ready = membershipSubmissionSchema.safeParse(value);
    if (ready.success) send.mutate(ready.data);
    else focusFirstError();
  };
  return (
    <div className="page narrow">
      <h1>Associar-se à ADVC</h1>
      <p className="lead">A associação organiza os encontros, mantém a árvore e apoia livros sobre a família. Este formulário começa o pedido, sem baixar a planilha.</p>
      <p className="hint">CPF, RG e endereço não são pedidos aqui. Se a ADVC precisar deles, ela combina com você.</p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <TextField label="Cidade onde você mora" autoComplete="address-level2" value={city} onChange={setCity} error={errors.city} />
        <TextField label="Estado ou país" autoComplete="address-level1" value={state} onChange={setState} error={errors.state} />
        <PersonPicker label="Você ou um parente no acervo (opcional)" value={relative} onChange={setRelative} />
        <TextArea label="Como você se liga à família? (opcional)" hint="Nome do seu pai, da sua mãe e dos avós, por exemplo." value={family} onChange={setFamily} error={errors.family} />
        <ContactFields value={contact} onChange={setContact} consent={consent} onConsent={setConsent} consentText="Autorizo a ADVC a guardar estes dados para responder ao meu pedido." errors={errors} />
        {send.isError && (
          <p className="notice error" role="alert">
            {send.error instanceof ApiError ? send.error.message : 'O envio não saiu. Confira sua internet e tente de novo.'}
          </p>
        )}
        <div className="stepbar">
          <button type="submit" className="button" disabled={send.isPending}>
            {send.isPending ? 'Enviando…' : 'Enviar pedido'}
          </button>
        </div>
      </form>
    </div>
  );
}
