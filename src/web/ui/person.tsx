import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { PersonSummary } from '../../shared/contracts';

export function Badges({ person }: { person: PersonSummary }) {
  return (
    <>
      {person.living && <span className="badge living">Dados protegidos</span>}
      {person.sample && <span className="badge sample">Pessoa fictícia</span>}
    </>
  );
}

interface Props {
  person: PersonSummary;
  /** Linha acima do nome. Use em lista na qual toda pessoa tem uma. */
  label?: ReactNode;
  /** Papel na família, em coluna própria à esquerda: “Pai”, “Filha”. */
  role?: string;
  /** Entra no fim da linha de datas. */
  extra?: string | undefined;
}

/** Nome na primeira linha, datas e lugar na segunda. É a mesma peça em toda lista do site. */
export function PersonBody({ person, label, role, extra }: Props) {
  const details = [person.lifespan, person.birthPlace?.split(',')[0], extra].filter(Boolean).join(' · ');
  return (
    <>
      {role && <span className="role">{role}</span>}
      <span className="person-text">
        {label && <small>{label}</small>}
        <strong>
          {person.name}
          {person.nickname && <em> ({person.nickname})</em>}
        </strong>
        {details && <small>{details}</small>}
        <Badges person={person} />
      </span>
    </>
  );
}

export function PersonLink(props: Props) {
  return (
    <Link className="person" to={`/pessoa/${props.person.id}`}>
      <PersonBody {...props} />
    </Link>
  );
}
