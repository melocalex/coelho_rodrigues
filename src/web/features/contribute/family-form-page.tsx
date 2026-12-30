import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { familySubmissionSchema } from '../../../shared/contracts';
import { checkFamilyDates } from '../../../shared/family-dates';
import { api, ApiError } from '../../app/api';
import { useTitle } from '../../ui/use-title';
import { emptyDraft, emptyPrivate, loadDraft, saveDraft, stepErrors, toSubmission, type Draft, type Private } from './family-draft';
import { FamilyStep, PersonStep, RelativeStep, ReviewStep, SourceStep } from './family-steps';
import { Receipt } from './receipt';
import { focusFirstError, type Errors } from './validate';

const STEPS = ['Quem é o parente', 'A pessoa', 'A família dela', 'A fonte', 'Conferir e enviar'];

export function FamilyFormPage() {
  useTitle('Incluir minha família');
  const [draft, setDraft] = useState<Draft>(() => loadDraft() ?? emptyDraft);
  const [extra, setExtraState] = useState<Private>(emptyPrivate);
  /** Depois da primeira tentativa, cada erro some assim que o campo fica certo. */
  const [tried, setTried] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const send = useMutation({ mutationFn: api.submit, gcTime: 0, onSuccess: () => saveDraft(null) });

  const { step } = draft;
  const errors: Errors = tried ? stepErrors(step, draft, extra) : {};
  const issues = checkFamilyDates({
    birth: draft.person.birth.value ? draft.person.birth : undefined,
    death: draft.person.living === 'nao' && draft.person.death.value ? draft.person.death : undefined,
    relative: draft.relation ? { relation: draft.relation, birthYear: draft.relative?.birthYear ?? null } : undefined,
    children: draft.children.filter((child) => child.birth.value),
  });
  const impossible = issues.some((issue) => issue.level === 'erro');

  const started = draft.relative !== null || draft.person.name !== '';
  useEffect(() => {
    if (started && !send.isSuccess) saveDraft(draft);
  }, [draft, started, send.isSuccess]);

  const set = (change: Partial<Draft>) => setDraft((current) => ({ ...current, ...change }));
  const setExtra = (change: Partial<Private>) => setExtraState((current) => ({ ...current, ...change }));
  const goTo = (next: number) => {
    setTried(false);
    set({ step: next });
    window.scrollTo(0, 0);
    heading.current?.focus();
  };
  const advance = () => {
    setTried(true);
    if (Object.keys(stepErrors(step, draft, extra)).length > 0 || impossible) focusFirstError();
    else if (step < STEPS.length - 1) goTo(step + 1);
    else submit();
  };
  const submit = () => {
    const ready = familySubmissionSchema.safeParse(toSubmission(draft, extra));
    if (ready.success) {
      send.mutate(ready.data);
      return;
    }
    // Um rascunho antigo pode ter um passo incompleto: volta ao primeiro deles.
    const broken = STEPS.findIndex((_, i) => Object.keys(stepErrors(i, draft, extra)).length > 0);
    goTo(broken);
    setTried(true);
  };

  if (send.isSuccess)
    return <Receipt protocol={send.data.protocol} title="Recebemos sua família" next="Um voluntário confere os dados antes de incluir na árvore. Se tiver dúvida, ele escreve para você." />;

  const props = { draft, set, errors };
  return (
    <div className="page narrow">
      <h1>Incluir minha família</h1>
      <div className="progress">
        <progress max={STEPS.length} value={step + 1} aria-label={`Passo ${step + 1} de ${STEPS.length}`} />
        <h2 ref={heading} tabIndex={-1}>
          <small>
            Passo {step + 1} de {STEPS.length}
          </small>
          {STEPS[step]}
        </h2>
      </div>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          advance();
        }}
      >
        {step === 0 && <RelativeStep {...props} />}
        {step === 1 && <PersonStep {...props} />}
        {step === 2 && <FamilyStep {...props} />}
        {step === 3 && <SourceStep {...props} extra={extra} setExtra={setExtra} />}
        {step === 4 && <ReviewStep {...props} extra={extra} setExtra={setExtra} goTo={goTo} />}
        {step > 0 && issues.length > 0 && (
          <div className={`notice ${impossible ? 'error' : ''}`} role="alert">
            <strong>{impossible ? 'Uma data não pode estar certa:' : 'Confira as datas. Você pode enviar assim mesmo:'}</strong>
            <ul className="plain">
              {issues.map((issue) => (
                <li key={issue.message}>{issue.message}</li>
              ))}
            </ul>
          </div>
        )}
        {send.isError && (
          <p className="notice error" role="alert">
            {send.error instanceof ApiError ? send.error.message : 'O envio não saiu. Confira sua internet e tente de novo. Nada se perdeu.'}
          </p>
        )}
        <div className="stepbar">
          {step > 0 && (
            <button type="button" className="button quiet" onClick={() => goTo(step - 1)}>
              Voltar
            </button>
          )}
          <button type="submit" className="button" disabled={send.isPending}>
            {step < STEPS.length - 1 ? 'Continuar' : send.isPending ? 'Enviando…' : 'Enviar'}
          </button>
        </div>
      </form>
      {started && (
        <p className="hint">
          O rascunho fica só neste aparelho, sem seu contato e sem a foto.{' '}
          <button
            type="button"
            className="linklike"
            onClick={() => {
              saveDraft(null);
              setDraft(emptyDraft);
              setExtraState(emptyPrivate);
              setTried(false);
            }}
          >
            Apagar rascunho
          </button>
        </p>
      )}
    </div>
  );
}
