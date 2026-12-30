import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { api } from '../../app/api';
import { PersonLink } from '../../ui/person';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { DocumentPhoto } from './document-photo';

export function RecordPage() {
  const id = Number(useParams().id);
  const query = useQuery({ queryKey: ['record', id], queryFn: () => api.record(id) });
  useTitle(query.data?.title ?? 'Registro');
  return (
    <Loaded query={query}>
      {(record) => (
        <article className="page">
          <p>
            <Link to="/registros">Todos os registros</Link>
          </p>
          <h1>{record.title}</h1>
          <p className="lead">
            {record.kind}, {record.year}. {record.place}.
          </p>
          <div className="columns">
            <div>
              <h2>Em resumo</h2>
              <p>{record.summary}</p>
              <DocumentPhoto recordId={record.id} title={record.title} />
              <h2>Texto original</h2>
              <blockquote className="document">{record.transcription}</blockquote>
              <p className="hint">{record.source}</p>
            </div>
            <div>
              <h2>Quem aparece</h2>
              <ul className="people">
                {record.people.map(({ role, person }) => (
                  <li key={person.id}>
                    <PersonLink person={person} label={role} />
                  </li>
                ))}
              </ul>
              <p className="hint">Outras pessoas citadas no texto ainda não têm página no acervo.</p>
            </div>
          </div>
        </article>
      )}
    </Loaded>
  );
}
