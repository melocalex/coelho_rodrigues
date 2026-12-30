import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../../app/api';
import { ExternalLink } from '../../ui/external-link';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { sizeText } from './file-text';

export function FilesPage() {
  useTitle('Arquivos');
  const query = useQuery({ queryKey: ['files'], queryFn: api.files });
  return (
    <div className="page">
      <h1>Arquivos para baixar</h1>
      <p className="lead">Cada arquivo abre em uma aba nova.</p>
      <Loaded query={query}>
        {({ items }) => (
          <ul className="files">
            {items
              .filter((file) => file.published)
              .map((file) => (
                <li key={file.id}>
                  <ExternalLink href={file.href}>
                    <b>{file.type}</b>
                    <span>
                      <strong>{file.title}</strong>
                      <span>{file.description}</span>
                      <small>{sizeText(file.size)}</small>
                    </span>
                  </ExternalLink>
                </li>
              ))}
          </ul>
        )}
      </Loaded>
      <p className="hint">
        É voluntário da ADVC? <Link to="/admin/arquivos">Envie um arquivo</Link>.
      </p>
    </div>
  );
}
