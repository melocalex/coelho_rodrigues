import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { PersonSummary } from '../../shared/contracts';

const initials = (name: string): string => {
  const words = name.split(' ').filter((word) => word.length > 2);
  return `${words[0]?.[0] ?? ''}${words.length > 1 ? (words.at(-1)?.[0] ?? '') : ''}`;
};

export function Avatar({ person }: { person: PersonSummary }) {
  return (
    <span className={`avatar ${person.sex === 'F' ? 'f' : 'm'}`} aria-hidden="true">
      {initials(person.name)}
    </span>
  );
}

export function Badges({ person }: { person: PersonSummary }) {
  return (
    <>
      {person.living && <span className="badge living">Dados protegidos</span>}
      {person.sample && <span className="badge sample">Pessoa fictícia</span>}
    </>
  );
}

/** Nome, datas e lugar de uma pessoa. É a mesma peça em toda lista do site. */
export function PersonBody({ person, label }: { person: PersonSummary; label?: ReactNode }) {
  return (
    <>
      <Avatar person={person} />
      <span className="person-text">
        {label && <small className="role">{label}</small>}
        <strong>
          {person.name}
          {person.nickname && <em> ({person.nickname})</em>}
        </strong>
        {(person.lifespan || person.birthPlace) && (
          <small>{[person.lifespan, person.birthPlace?.split(',')[0]].filter(Boolean).join(' · ')}</small>
        )}
        <Badges person={person} />
      </span>
    </>
  );
}

export function PersonLink({ person, label }: { person: PersonSummary; label?: ReactNode }) {
  return (
    <Link className="person" to={`/pessoa/${person.id}`}>
      <PersonBody person={person} label={label} />
    </Link>
  );
}
