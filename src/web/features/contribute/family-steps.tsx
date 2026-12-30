import { useQuery } from '@tanstack/react-query';
import { RELATIONS } from '../../../shared/contracts';
import { tidyName } from '../../../shared/text';
import { api } from '../../app/api';
import { PersonLink } from '../../ui/person';
import { PersonPicker } from '../../ui/person-picker';
import { useDebounced } from '../../ui/use-debounced';
import { ContactFields } from './contact';
import type { Draft, Private, SetDraft } from './family-draft';
import { Choice, DateField, TextArea, TextField } from './fields';
import { PhotoField } from './photo-field';
import type { Errors } from './validate';

interface StepProps {
  draft: Draft;
  set: SetDraft;
  errors: Errors;
}

export function RelativeStep({ draft, set, errors }: StepProps) {
  const first = draft.relative?.name.split(' ')[0];
  return (
    <>
      <p className="lead">Toda família nova se liga a alguém que já está no acervo. Comece por um pai, avó ou bisavô.</p>
      <PersonPicker label="Parente que já está no acervo" value={draft.relative} onChange={(relative) => set({ relative })} error={errors.relatedPersonId} />
      {draft.relative && (
        <Choice legend={`A pessoa que você vai incluir é o quê de ${first}?`} options={RELATIONS} value={draft.relation} onChange={(relation) => set({ relation })} error={errors.relation} />
      )}
    </>
  );
}

export function PersonStep({ draft, set, errors }: StepProps) {
  const { person } = draft;
  const setPerson = (change: Partial<Draft['person']>) => set({ person: { ...person, ...change } });
  return (
    <>
      <TextField
        label="Nome completo"
        autoComplete="off"
        value={person.name}
        onChange={(name) => setPerson({ name })}
        onBlur={() => setPerson({ name: tidyName(person.name) })}
        error={errors['person.name']}
        hint="Para mulheres, prefira o nome de solteira."
      />
      <Similar name={person.name} />
      <Choice legend="Sexo no registro" options={{ F: 'Feminino', M: 'Masculino' }} value={person.sex} onChange={(sex) => setPerson({ sex })} error={errors['person.sex']} />
      <DateField label="Nascimento" value={person.birth} onChange={(birth) => setPerson({ birth })} error={errors['person.birth.value']} />
      <TextField label="Onde nasceu" value={person.birthPlace} onChange={(birthPlace) => setPerson({ birthPlace })} placeholder="Cidade, estado" error={errors['person.birthPlace']} />
      <Choice legend="Está viva hoje?" options={{ sim: 'Sim', nao: 'Não' }} value={person.living} onChange={(living) => setPerson({ living })} error={errors['person.living']} />
      {person.living === 'sim' && <p className="hint">O site vai mostrar só o nome e a família. Data e lugar ficam guardados e ocultos.</p>}
      {person.living === 'nao' && (
        <>
          <DateField label="Falecimento" value={person.death} onChange={(death) => setPerson({ death })} error={errors['person.death.value']} />
          <TextField label="Onde faleceu" value={person.deathPlace} onChange={(deathPlace) => setPerson({ deathPlace })} placeholder="Cidade, estado" error={errors['person.deathPlace']} />
        </>
      )}
      <TextField label="Profissão (opcional)" value={person.occupation} onChange={(occupation) => setPerson({ occupation })} error={errors['person.occupation']} />
      <MoreAboutPerson person={person} setPerson={setPerson} errors={errors} />
    </>
  );
}

interface MoreProps {
  person: Draft['person'];
  setPerson: (change: Partial<Draft['person']>) => void;
  errors: Errors;
}

/** O resto da ficha em Word da ADVC. Fechado, para o passo continuar curto. */
function MoreAboutPerson({ person, setPerson, errors }: MoreProps) {
  const wrong = ['baptism.value', 'burial.value', 'familySearchId'].some((field) => errors[`person.${field}`]);
  return (
    <details open={wrong || undefined}>
      <summary>Apelido, batismo, notas e mais (opcional)</summary>
      <TextField label="Apelido" value={person.nickname} onChange={(nickname) => setPerson({ nickname })} error={errors['person.nickname']} />
      <TextField label="Nome de casada ou casado" value={person.marriedName} onChange={(marriedName) => setPerson({ marriedName })} error={errors['person.marriedName']} />
      <DateField label="Batismo" value={person.baptism} onChange={(baptism) => setPerson({ baptism })} error={errors['person.baptism.value']} />
      <TextField label="Onde foi o batismo" value={person.baptismPlace} onChange={(baptismPlace) => setPerson({ baptismPlace })} placeholder="Igreja, cidade" error={errors['person.baptismPlace']} />
      {person.living === 'nao' && (
        <>
          <DateField label="Sepultamento" value={person.burial} onChange={(burial) => setPerson({ burial })} error={errors['person.burial.value']} />
          <TextField label="Onde foi o sepultamento" value={person.burialPlace} onChange={(burialPlace) => setPerson({ burialPlace })} placeholder="Cemitério, cidade" error={errors['person.burialPlace']} />
        </>
      )}
      <TextField label="Código no FamilySearch" value={person.familySearchId} onChange={(familySearchId) => setPerson({ familySearchId })} placeholder="LJRP-L7R" error={errors['person.familySearchId']} />
      <TextArea label="Notas sobre a pessoa" max={2000} value={person.notes} onChange={(notes) => setPerson({ notes })} error={errors['person.notes']} />
    </details>
  );
}

/** Avisa quando alguém com nome parecido já está no acervo. */
function Similar({ name }: { name: string }) {
  const term = useDebounced(name.trim(), 400);
  const { data } = useQuery({ queryKey: ['similar', term], queryFn: () => api.similar(term), enabled: term.length >= 8 });
  if (!data || data.items.length === 0) return null;
  return (
    <output className="notice">
      <strong>Já existe alguém com nome parecido. É a mesma pessoa?</strong>
      <ul className="people">
        {data.items.map((person) => (
          <li key={person.id}>
            <PersonLink person={person} />
          </li>
        ))}
      </ul>
    </output>
  );
}

const ENDINGS = { nao: 'Não', separacao: 'Separação', divorcio: 'Divórcio' };

export function FamilyStep({ draft, set, errors }: StepProps) {
  const setChild = (index: number, change: Partial<Draft['children'][number]>) =>
    set({ children: draft.children.map((child, i) => (i === index ? { ...child, ...change } : child)) });
  return (
    <>
      <TextField label="Marido ou esposa (opcional)" value={draft.spouseName} onChange={(spouseName) => set({ spouseName })} onBlur={() => set({ spouseName: tidyName(draft.spouseName) })} error={errors.spouseName} />
      {draft.spouseName.trim() && (
        <>
          <DateField label="Casamento" value={draft.marriage} onChange={(marriage) => set({ marriage })} error={errors['marriage.value']} />
          <TextField label="Onde se casaram" value={draft.marriagePlace} onChange={(marriagePlace) => set({ marriagePlace })} placeholder="Cidade, estado" error={errors.marriagePlace} />
          <p className="hint">Sabe mais sobre o marido ou a esposa? Envie outro formulário para ele ou ela.</p>
          <Choice legend="O casal se separou?" options={ENDINGS} value={draft.ending || 'nao'} onChange={(ending) => set({ ending: ending === 'nao' ? '' : ending })} />
          {draft.ending && <DateField label="Quando se separaram" value={draft.endingDate} onChange={(endingDate) => set({ endingDate })} error={errors['endingDate.value']} />}
        </>
      )}
      <h3>Filhos</h3>
      {draft.children.length === 0 && <p className="hint">Se não teve filhos, ou se você não sabe, siga em frente.</p>}
      {draft.children.map((child, index) => (
        <fieldset className="child" key={child.key}>
          <legend>{index + 1}º filho ou filha</legend>
          <TextField label="Nome" value={child.name} onChange={(name) => setChild(index, { name })} onBlur={() => setChild(index, { name: tidyName(child.name) })} error={errors[`children.${index}.name`]} />
          <Choice legend="Sexo no registro" options={{ F: 'Feminino', M: 'Masculino' }} value={child.sex} onChange={(sex) => setChild(index, { sex })} />
          <DateField label="Nascimento" value={child.birth} onChange={(birth) => setChild(index, { birth })} error={errors[`children.${index}.birth.value`]} />
          <button type="button" className="linklike" onClick={() => set({ children: draft.children.filter((_, i) => i !== index) })}>
            Tirar da lista
          </button>
        </fieldset>
      ))}
      {draft.children.length < 25 && (
        <button type="button" className="button quiet" onClick={() => set({ children: [...draft.children, { key: String(Date.now()), name: '', sex: '', birth: { precision: 'ano', value: '' } }] })}>
          Adicionar filho ou filha
        </button>
      )}
    </>
  );
}

interface PrivateProps {
  extra: Private;
  setExtra: (change: Partial<Private>) => void;
}

export function SourceStep({ draft, set, errors, extra, setExtra }: StepProps & PrivateProps) {
  return (
    <>
      <TextArea
        label="Como você sabe disso?"
        value={draft.source}
        onChange={(source) => set({ source })}
        error={errors.source}
        hint="Exemplos: certidão, livro da igreja, lápide, conversa com a avó. Lembrança de família também vale."
      />
      <PhotoField value={extra.photo} onChange={(photo) => setExtra({ photo })} />
    </>
  );
}

const dateText = ({ precision, value }: Draft['person']['birth']): string => {
  if (precision === 'desconhecida') return 'não sei';
  if (precision === 'cerca') return `por volta de ${value}`;
  return precision === 'exata' ? value.split('-').toReversed().join('/') : value;
};

export function ReviewStep({ draft, errors, extra, setExtra, goTo }: StepProps & PrivateProps & { goTo: (step: number) => void }) {
  const { person } = draft;
  const extras = [
    person.nickname && 'apelido', person.marriedName && 'nome de casada ou casado', (person.baptism.value || person.baptismPlace) && 'batismo',
    person.living === 'nao' && (person.burial.value || person.burialPlace) && 'sepultamento', person.familySearchId && 'FamilySearch', person.notes && 'notas',
  ].filter(Boolean);
  const rows: [string, string, number][] = [
    ['Parente', `${draft.relation ? RELATIONS[draft.relation] : ''} de ${draft.relative?.name ?? ''}`, 0],
    ['Nome', person.name, 1],
    ['Nascimento', [dateText(person.birth), person.birthPlace].filter(Boolean).join(', '), 1],
    ...(person.living === 'nao' ? [['Falecimento', [dateText(person.death), person.deathPlace].filter(Boolean).join(', '), 1] as [string, string, number]] : []),
    ['Mais detalhes', extras.join(', ') || 'nenhum', 1],
    ['Casamento', [draft.spouseName || 'não informado', draft.spouseName && draft.marriage.value ? dateText(draft.marriage) : ''].filter(Boolean).join(', '), 2],
    ['Filhos', draft.children.map((child) => child.name).join(', ') || 'nenhum informado', 2],
    ['Fonte', draft.source || 'não informada', 3],
    ['Foto', extra.photo ? 'uma foto' : 'nenhuma', 3],
  ];
  return (
    <>
      <dl className="review">
        {rows.map(([label, value, step]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
            <button type="button" className="linklike" aria-label={`Mudar ${label.toLowerCase()}`} onClick={() => goTo(step)}>
              Mudar
            </button>
          </div>
        ))}
      </dl>
      <h3>Quem está enviando</h3>
      <ContactFields
        value={extra.contact}
        onChange={(contact) => setExtra({ contact })}
        consent={extra.consent}
        onConsent={(consent) => setExtra({ consent })}
        consentText="Autorizo a ADVC a guardar estes dados para a árvore da família. As pessoas vivas que citei sabem deste envio."
        errors={errors}
      />
    </>
  );
}
