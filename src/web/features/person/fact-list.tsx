import type { Evidence, PersonDetail } from '../../../shared/contracts';

const CONFIDENCE: Record<Evidence['confidence'], string> = {
  CONFIRMADO: 'Confirmado',
  PROVAVEL: 'Provável',
  INCERTO: 'Incerto',
};

/** Fatos com a prova de cada um. Quando as fontes discordam, todas aparecem. */
export function FactList({ facts }: { facts: PersonDetail['facts'] }) {
  return (
    <section>
      <h2>Fatos e fontes</h2>
      <dl className="facts">
        {facts.map((fact) => (
          <div key={fact.field}>
            <dt>{fact.label}</dt>
            <dd>
              {fact.value && <strong>{fact.value}</strong>}
              {fact.place && <span>{fact.place}</span>}
              {fact.evidence.length > 1 && <p className="disagree">As fontes não concordam.</p>}
              {fact.evidence.map((item) => (
                <Source key={item.source} item={item} />
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Source({ item }: { item: Evidence }) {
  return (
    <details className="source">
      <summary>
        <span className={`trust ${item.confidence.toLowerCase()}`}>{CONFIDENCE[item.confidence]}</span> {item.value}
      </summary>
      <p>{item.source}</p>
      {item.note && <p>{item.note}</p>}
    </details>
  );
}
