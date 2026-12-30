import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useBlocker, useParams } from 'react-router';
import { contentSchema, isSectionId, sectionOf, type AnyContent, type AnySection, type SectionId } from '../../../shared/texts';
import { api, messageOf } from '../../app/api';
import { ExternalLink } from '../../ui/external-link';
import { Loaded } from '../../ui/states';
import { TextArea, TextField } from '../contribute/fields';
import { errorsOf, focusFirstError, type Errors } from '../contribute/validate';
import { ConfirmButton } from './confirm-button';

export function TextEditorPanel() {
  const id = useParams().section ?? '';
  return (
    <>
      <p>
        <Link to="/admin/textos">Todos os textos</Link>
      </p>
      {isSectionId(id) ? <Opened key={id} id={id} /> : <p className="notice">Este texto não existe.</p>}
    </>
  );
}

/** Sempre abre o texto que está no servidor agora, nunca uma cópia guardada. */
function Opened({ id }: { id: SectionId }) {
  const query = useQuery({ queryKey: ['text', id], queryFn: () => api.text(id), gcTime: 0, staleTime: Infinity });
  return <Loaded query={query}>{(saved) => <Editor id={id} saved={saved} />}</Loaded>;
}

interface Draft {
  fields: Record<string, string>;
  /** `key` acompanha o item quando ele muda de lugar. */
  items: { key: string; values: Record<string, string> }[];
}
const toDraft = (content: AnyContent): Draft => ({ fields: content.fields, items: content.items.map((values) => ({ key: crypto.randomUUID(), values })) });

function Editor({ id, saved }: { id: SectionId; saved: AnyContent }) {
  const { title, page, fields, item, defaults } = sectionOf(id);
  const client = useQueryClient();
  const [draft, setDraft] = useState(() => toDraft(saved));
  const [dirty, setDirty] = useState(false);
  const [tried, setTried] = useState(false);
  const content = { fields: draft.fields, items: draft.items.map(({ values }) => values) };
  const errors: Errors = tried ? errorsOf(contentSchema(id), content) : {};

  const settle = () => {
    setDirty(false);
    setTried(false);
    return Promise.all([client.invalidateQueries({ queryKey: ['texts'] }), client.invalidateQueries({ queryKey: ['book'] })]);
  };
  const save = useMutation({ mutationFn: api.saveText, onSuccess: settle });
  const reset = useMutation({
    mutationFn: api.resetText,
    onSuccess: () => {
      setDraft(toDraft(defaults));
      return settle();
    },
  });
  const edit = (next: Draft) => {
    setDraft(next);
    setDirty(true);
    save.reset();
    reset.reset();
  };
  const submit = () => {
    setTried(true);
    const ready = contentSchema(id).safeParse(content);
    if (ready.success) save.mutate({ id, content: ready.data });
    else focusFirstError();
  };
  const move = (from: number, to: number) => {
    const items = [...draft.items];
    items.splice(to, 0, ...items.splice(from, 1));
    edit({ ...draft, items });
  };
  const error = save.error ?? reset.error;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h2>{title}</h2>
      <p>
        <ExternalLink href={page}>Ver a página</ExternalLink>
      </p>
      <Inputs fields={fields} values={draft.fields} errors={errors} path="fields" onChange={(next) => edit({ ...draft, fields: next })} />
      {item && (
        <ol className="items">
          {draft.items.map(({ key, values }, i) => {
            const path = `items.${i}`;
            const name = Object.values(values).find(Boolean);
            const wrong = Object.keys(errors).some((at) => at.startsWith(`${path}.`));
            return (
              <li key={key}>
                <Foldable startOpen={!name} wrong={wrong} title={name ? `${item.name} ${i + 1}: ${values.titulo || name}` : `${item.name} ${i + 1}`}>
                  <Inputs fields={item.fields} values={values} errors={errors} path={path} onChange={(next) => edit({ ...draft, items: draft.items.with(i, { key, values: next }) })} />
                  {!item.fixed && (
                    <p className="actions">
                      {i > 0 && (
                        <button type="button" className="linklike" onClick={() => move(i, i - 1)}>
                          Subir
                        </button>
                      )}
                      {i < draft.items.length - 1 && (
                        <button type="button" className="linklike" onClick={() => move(i, i + 1)}>
                          Descer
                        </button>
                      )}
                      <button type="button" className="linklike danger" onClick={() => edit({ ...draft, items: draft.items.toSpliced(i, 1) })}>
                        Tirar da lista
                      </button>
                    </p>
                  )}
                </Foldable>
              </li>
            );
          })}
        </ol>
      )}
      {errors.items && <p className="field-error">{errors.items}</p>}
      {item && !item.fixed && (
        <button
          type="button"
          className="button quiet"
          onClick={() => edit({ ...draft, items: [{ key: crypto.randomUUID(), values: Object.fromEntries(Object.keys(item.fields).map((field) => [field, ''])) }, ...draft.items] })}
        >
          Incluir {item.name.toLowerCase()}
        </button>
      )}
      {error && (
        <p className="notice error" role="alert">
          {messageOf(error)}
        </p>
      )}
      <div className="stepbar">
        <button type="submit" className="button" disabled={!dirty || save.isPending}>
          {save.isPending ? 'Salvando…' : 'Salvar e publicar'}
        </button>
      </div>
      <output>{dirty ? 'Há mudanças não salvas.' : save.isSuccess || reset.isSuccess ? 'Publicado. O site já mostra este texto.' : ''}</output>
      <p className="actions">
        <ConfirmButton label="Voltar ao texto de fábrica" confirm="Trocar tudo desta seção pelo texto de fábrica" onConfirm={() => reset.mutate(id)} />
      </p>
      <LeaveGuard dirty={dirty} />
    </form>
  );
}

/** Item novo ou com erro começa aberto. Depois, só quem edita abre e fecha. */
function Foldable({ startOpen, wrong, title, children }: { startOpen: boolean; wrong: boolean; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <details open={open || wrong} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}

interface InputsProps {
  fields: AnySection['fields'];
  values: Record<string, string>;
  errors: Errors;
  path: string;
  onChange: (values: Record<string, string>) => void;
}

function Inputs({ fields, values, errors, path, onChange }: InputsProps) {
  return Object.entries(fields).map(([key, field]) => {
    const common = {
      label: field.optional ? `${field.label} (opcional)` : field.label,
      value: values[key] ?? '',
      onChange: (value: string) => onChange({ ...values, [key]: value }),
      error: errors[`${path}.${key}`],
    };
    if (field.long) return <TextArea key={key} {...common} max={field.max} hint={field.marks ? 'Uma linha em branco começa outro parágrafo. Comece com ## para título, > para citação e - para item de lista.' : 'Uma linha em branco começa outro parágrafo.'} />;
    return <TextField key={key} {...common} maxLength={field.max} {...(field.link === 'fora' && { type: 'url', placeholder: 'https://' })} />;
  });
}

/** Segura a saída com mudanças não salvas: na navegação do site e ao fechar a aba. */
function LeaveGuard({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  if (blocker.state !== 'blocked') return null;
  return (
    <div className="notice error" role="alert">
      <p>Você ainda não salvou.</p>
      <p className="actions">
        <button type="button" className="button quiet" onClick={() => blocker.reset()}>
          Continuar editando
        </button>
        <button type="button" className="linklike danger" onClick={() => blocker.proceed()}>
          Sair sem salvar
        </button>
      </p>
    </div>
  );
}
