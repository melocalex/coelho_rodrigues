import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ROOT_PERSON_ID, type PersonDetail } from '../../../shared/contracts';
import { api } from '../../app/api';
import { remember, setMe, useMe } from '../../app/stored';
import { ExternalLink } from '../../ui/external-link';
import { Icon } from '../../ui/icon';
import { Badges, PersonLink } from '../../ui/person';
import { PrintButton } from '../../ui/print-button';
import { Restored } from '../../ui/restored';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { FactList } from './fact-list';
import { Lineage } from './lineage';
import { PlaceMap } from './place-map';

export function PersonPage() {
  const id = Number(useParams().id);
  const query = useQuery({ queryKey: ['person', id], queryFn: () => api.person(id) });
  return <Loaded query={query}>{(person) => <Profile key={person.id} person={person} />}</Loaded>;
}

function Profile({ person }: { person: PersonDetail }) {
  useTitle(person.name);
  useEffect(() => remember({ id: person.id, name: person.name }), [person.id, person.name]);
  const generation = person.lineage.length;
  return (
    <article>
      <header className="profile">
        <div className="page">
          {person.id === ROOT_PERSON_ID && <Restored name="valerio" size={[1008, 1491]} alt="Retrato desenhado de Valério, de barba longa e paletó claro." />}
          <div>
            <h1>{person.name}</h1>
            <p>
              {person.nickname && <>Conhecido por {person.nickname}. </>}
              {person.lifespan}
              {person.age && `. Viveu ${person.age}`}
            </p>
            <p className="meta">
              <span>Nº {person.id}</span>
              {generation > 1 && <span>{generation}ª geração</span>}
              {person.familySearchId && <ExternalLink href={`https://www.familysearch.org/tree/person/details/${person.familySearchId}`}>FamilySearch {person.familySearchId}</ExternalLink>}
              <Badges person={person} />
            </p>
          </div>
        </div>
      </header>
      <div className="page">
        <Actions person={person} />
        <MyKinship person={person} />
        <div className="columns">
          <div>
            {person.living && (
              <p className="notice">Esta pessoa está viva. Por respeito à privacidade, o site mostra só o nome e a família.</p>
            )}
            {person.facts.length > 0 && <FactList facts={person.facts} />}
            <PlaceMap facts={person.facts} />
            {person.notes && <Notes text={person.notes} />}
            <Hints person={person} />
            <Records records={person.records} />
          </div>
          <div>
            <Family person={person} />
          </div>
        </div>
        <Lineage person={person} />
      </div>
    </article>
  );
}

function Actions({ person }: { person: PersonDetail }) {
  const me = useMe();
  const generation = person.lineage.length;
  const message = `${person.name} na árvore da família Coelho Rodrigues: ${window.location.origin}/pessoa/${person.id}`;
  return (
    <ul className="toolbar">
      <li>
        <Link to={`/arvore/${person.id}`}>
          <Icon name="tree" /> Ver árvore
        </Link>
      </li>
      <li>
        <Link to={`/locais?pessoa=${person.id}`}>
          <Icon name="map" /> Mapa da linhagem
        </Link>
      </li>
      <li>
        <ExternalLink href={`https://wa.me/?text=${encodeURIComponent(message)}`}>
          <Icon name="share" /> Mandar no WhatsApp
        </ExternalLink>
      </li>
      {generation > 1 && (
        <li>
          <a href="#vinculo">
            <Icon name="link" /> Vínculo com Valério
          </a>
        </li>
      )}
      {me?.id !== person.id && (
        <li>
          <button type="button" onClick={() => setMe({ id: person.id, name: person.name })}>
            <Icon name="pin" /> Sou eu
          </button>
        </li>
      )}
      <li>
        <Link to={`/participar/corrigir/${person.id}`}>
          <Icon name="edit" /> Corrigir
        </Link>
      </li>
      {!person.living && (
        <li>
          <a href={`/v1/people/${person.id}/gedcom`} download title="Arquivo GEDCOM, aceito por outros programas de genealogia. Não inclui pessoas vivas.">
            <Icon name="download" /> Baixar ramo
          </a>
        </li>
      )}
      <li>
        <PrintButton />
      </li>
    </ul>
  );
}

/** Quem tocou em “Sou eu” vê o próprio parentesco em toda página. */
function MyKinship({ person }: { person: PersonDetail }) {
  const me = useMe();
  const { data } = useQuery({
    queryKey: ['kinship', me?.id, person.id],
    queryFn: () => api.kinship(me!.id, person.id),
    enabled: me !== null && me.id !== person.id,
  });
  if (!me || !data?.sentence) return null;
  return (
    <p className="kin">
      {data.sentence} <Link to={`/parentesco?de=${me.id}&para=${person.id}`}>Ver o caminho</Link>
    </p>
  );
}

const NOTE_LIMIT = 280;

function Notes({ text }: { text: string }) {
  const [open, setOpen] = useState(text.length <= NOTE_LIMIT);
  return (
    <section>
      <h2>Vida</h2>
      <p>{open ? text : `${text.slice(0, text.lastIndexOf(' ', NOTE_LIMIT))}…`}</p>
      {!open && (
        <button type="button" className="linklike" onClick={() => setOpen(true)}>
          Ler tudo
        </button>
      )}
    </section>
  );
}

function Hints({ person }: { person: PersonDetail }) {
  if (person.hints.length === 0 || person.sample) return null;
  return (
    <section className="hints">
      <h2>Você pode ajudar</h2>
      <ul className="plain">
        {person.hints.map((hint) => (
          <li key={hint.question}>
            <Link to={`/participar/corrigir/${person.id}?campo=${hint.field}`}>{hint.question}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Records({ records }: { records: PersonDetail['records'] }) {
  if (records.length === 0) return null;
  return (
    <section>
      <h2>Registros antigos</h2>
      <ul className="record-list">
        {records.map((record) => (
          <li key={record.id}>
            <Link to={`/registros/${record.id}`}>
              <b>{record.year}</b>
              <span>
                <strong>{record.title}</strong>
                <small>Aqui aparece como: {record.role.toLowerCase()}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Family({ person }: { person: PersonDetail }) {
  const parents = [
    { who: person.father, label: 'Pai' },
    { who: person.mother, label: 'Mãe' },
  ];
  return (
    <>
      {(person.father ?? person.mother) && (
        <section>
          <h2>Pais</h2>
          <ul className="people">
            {parents.map(({ who, label }) => who && <li key={who.id}><PersonLink person={who} role={label} /></li>)}
          </ul>
        </section>
      )}
      {person.families.map((family) => (
        <section key={family.spouse?.id ?? 'sem-conjuge'}>
          {family.spouse && (
            <>
              <h2>Casamento</h2>
              {family.label && <p className="hint">{family.label[0]?.toUpperCase() + family.label.slice(1)}.</p>}
              <ul className="people">
                <li>
                  <PersonLink person={family.spouse} role={family.spouse.sex === 'F' ? 'Esposa' : 'Marido'} />
                </li>
              </ul>
            </>
          )}
          <Children people={family.children} />
        </section>
      ))}
      {person.siblings.length > 0 && (
        <details className="siblings">
          <summary>Irmãos ({person.siblings.length})</summary>
          <ul className="people">
            {person.siblings.map((sibling) => (
              <li key={sibling.id}>
                <PersonLink person={sibling} role={sibling.sex === 'F' ? 'Irmã' : 'Irmão'} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

const CHILDREN_SHOWN = 6;

function Children({ people }: { people: PersonDetail['siblings'] }) {
  const [all, setAll] = useState(false);
  const shown = all ? people : people.slice(0, CHILDREN_SHOWN);
  if (people.length === 0) return null;
  // Só promete a ordem de idade quando todos têm ano. Quem está vivo nunca tem, e assim a posição não entrega a idade.
  const years = people.map((child) => child.birthYear);
  const byAge = people.length > 1 && years.every((year, i) => year !== null && year >= (years[i - 1] ?? 0));
  return (
    <>
      <h2>{people.length === 1 ? '1 filho' : `${people.length} filhos`}</h2>
      {byAge && <p className="hint">Do mais velho ao mais novo.</p>}
      <ol className="people">
        {shown.map((child) => (
          <li key={child.id}>
            <PersonLink person={child} role={child.sex === 'F' ? 'Filha' : 'Filho'} extra={child.childCount > 0 ? `${child.childCount} ${child.childCount === 1 ? 'filho' : 'filhos'} no site` : undefined} />
          </li>
        ))}
      </ol>
      {shown.length < people.length && (
        <button type="button" className="button quiet" onClick={() => setAll(true)}>
          Mostrar os {people.length} filhos
        </button>
      )}
    </>
  );
}
