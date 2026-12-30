import type { PersonDetail } from '../../../shared/contracts';
import { PersonLink } from '../../ui/person';

/** O caminho de Valério até a pessoa, uma geração por linha. */
export function Lineage({ person }: { person: PersonDetail }) {
  if (person.lineage.length < 2) return null;
  return (
    <section>
      <h2>De Valério até {person.name.split(' ')[0]}</h2>
      <ol className="lineage">
        {person.lineage.map((step, i) => (
          <li key={step.id}>
            <PersonLink person={step} label={`${i + 1}ª geração`} />
          </li>
        ))}
      </ol>
    </section>
  );
}
