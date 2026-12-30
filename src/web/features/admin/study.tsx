import { Link } from 'react-router';
import { SUBMISSION_KINDS, type InboxDetail } from '../../../shared/contracts';
import { PersonLink } from '../../ui/person';
import { dayAndTime } from './dates';
import { STATUS } from './labels';

/** Tudo que ajuda a decidir, junto: o que está no acervo, o que foi enviado, e o que pode ser repetido. */
export function Study({ item }: { item: InboxDetail }) {
  const { person, lines, warnings, similar, others, field } = item;
  return (
    <>
      <div className={person ? 'compare' : undefined}>
        <section>
          <h3>O que foi enviado</h3>
          <dl>
            {lines.map((line, i) => (
              // Duas linhas podem ter o mesmo rótulo, e a ordem delas nunca muda.
              // oxlint-disable-next-line react/no-array-index-key
              <div key={i} className={line.label === 'Informação correta' ? 'asked' : undefined}>
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        {person && (
          <section>
            <h3>No acervo hoje</h3>
            <p>
              <Link to={`/pessoa/${person.id}`}>{person.name}</Link>
            </p>
            {person.living && <p className="hint">Pessoa viva, ou sem confirmação de falecimento. O painel mostra só o que o site mostra.</p>}
            <dl>
              {person.now.map((line) => (
                <div key={line.label} className={line.field === field ? 'asked' : undefined}>
                  <dt>{line.label}</dt>
                  <dd>{line.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
      {warnings.map((warning) => (
        <p className="notice" key={warning}>
          {warning}
        </p>
      ))}
      {similar.length > 0 && (
        <section>
          <h3>Pode já estar no acervo</h3>
          <ul className="people">
            {similar.map((found) => (
              <li key={found.id}>
                <PersonLink person={found} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {others.length > 0 && (
        <section>
          <h3>Outros envios ligados a este</h3>
          <ul className="log">
            {others.map((other) => (
              <li key={other.id}>
                <time dateTime={other.createdAt}>{dayAndTime(other.createdAt)}</time>
                <span>
                  <Link to={`/admin/envios/${other.id}`}>
                    {SUBMISSION_KINDS[other.kind]}, de {other.name}
                  </Link>
                  . {STATUS[other.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
