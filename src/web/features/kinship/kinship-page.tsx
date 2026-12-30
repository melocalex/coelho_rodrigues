import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import type { Kinship, PersonSummary } from '../../../shared/contracts';
import { api } from '../../app/api';
import { useMe } from '../../app/stored';
import { PersonLink } from '../../ui/person';
import { PersonPicker } from '../../ui/person-picker';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';

export function KinshipPage() {
  useTitle('Como somos parentes?');
  const me = useMe();
  const [params, setParams] = useSearchParams();
  const from = Number(params.get('de') ?? me?.id ?? 0);
  const to = Number(params.get('para') ?? 0);
  const choose = (key: 'de' | 'para', person: PersonSummary | null) => {
    const next = { de: String(from || ''), para: String(to || ''), [key]: String(person?.id ?? 0) };
    setParams(next, { replace: true });
  };
  const query = useQuery({ queryKey: ['kinship', from, to], queryFn: () => api.kinship(from, to), enabled: from > 0 && to > 0 });
  return (
    <div className="page">
      <h1>Como somos parentes?</h1>
      <div className="pair">
        <Side label="Primeira pessoa" id={from} onChange={(person) => choose('de', person)} />
        <Side label="Segunda pessoa" id={to} onChange={(person) => choose('para', person)} />
      </div>
      {from > 0 && to > 0 ? <Loaded query={query}>{(data) => <Result data={data} />}</Loaded> : <p className="hint">Escolha as duas pessoas para ver o caminho entre elas.</p>}
    </div>
  );
}

function Side({ label, id, onChange }: { label: string; id: number; onChange: (person: PersonSummary | null) => void }) {
  const { data } = useQuery({ queryKey: ['person', id], queryFn: () => api.person(id), enabled: id > 0 });
  return <PersonPicker label={label} value={id > 0 ? (data ?? null) : null} onChange={onChange} />;
}

function Result({ data }: { data: Kinship }) {
  if (!data.sentence)
    return <p className="notice">O acervo ainda não mostra ligação entre estas pessoas. Isso pode mudar quando mais famílias forem incluídas.</p>;
  return (
    <section>
      <p className="verdict">{data.sentence}</p>
      {data.ancestors.length > 0 && data.fromPath.length + data.toPath.length > 0 && (
        <div className="meeting">
          <div className="top">
            <h2>{data.fromPath.length > 0 && data.toPath.length > 0 ? 'Ancestrais em comum' : 'Ancestral'}</h2>
            <ul className="people">
              {data.ancestors.map((person) => (
                <li key={person.id}>
                  <PersonLink person={person} />
                </li>
              ))}
            </ul>
          </div>
          <div className="sides">
            <Path people={data.fromPath} target={data.from} />
            <Path people={data.toPath} target={data.to} />
          </div>
        </div>
      )}
    </section>
  );
}

function Path({ people, target }: { people: PersonSummary[]; target: PersonSummary }) {
  if (people.length === 0) return null;
  return (
    <div>
      <h3>Até {target.name.split(' ')[0]}</h3>
      <ol className="lineage">
        {people.map((person) => (
          <li key={person.id}>
            <PersonLink person={person} />
          </li>
        ))}
      </ol>
    </div>
  );
}
