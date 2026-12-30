import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../../app/api';
import { Loaded } from '../../ui/states';

const percent = (filled: number, of: number): number => (of === 0 ? 0 : Math.floor((filled / of) * 100));

export function AuditPanel() {
  const query = useQuery({ queryKey: ['inbox', 'auditoria'], queryFn: api.audit, staleTime: 0 });
  return (
    <section>
      <h2>Auditoria do acervo</h2>
      <p className="hint">O site confere tudo ao abrir esta página. Ele só aponta: nada é mudado.</p>
      <Loaded query={query}>
        {({ types, checks }) => {
          const wrong = checks.filter((check) => check.count > 0);
          const fine = checks.filter((check) => check.count === 0);
          return (
            <>
              <h3>{wrong.length === 0 ? 'Nada a conferir' : 'A conferir'}</h3>
              <ul className="audit">
                {wrong.map(({ label, help, count, examples }) => (
                  <li key={label}>
                    <details>
                      <summary>
                        <b>{count}</b> {label}
                      </summary>
                      <p className="hint">{help}</p>
                      <ul>
                        {examples.map(({ name, path }) => (
                          <li key={path + name}>
                            <Link to={path}>{name}</Link>
                          </li>
                        ))}
                      </ul>
                      {count > examples.length && <p className="hint">Estes são os {examples.length} primeiros.</p>}
                    </details>
                  </li>
                ))}
              </ul>
              {fine.length > 0 && (
                <details>
                  <summary>{fine.length} conferências sem problema</summary>
                  <ul className="plain">
                    {fine.map(({ label }) => (
                      <li key={label}>{label}</li>
                    ))}
                  </ul>
                </details>
              )}
              <h3>O que está preenchido</h3>
              <div className="filled">
                {types.map(({ name, total, fields }) => (
                  <section key={name}>
                    <h4>
                      {name}: {total}
                    </h4>
                    {fields.map(({ label, filled, of }) => (
                      <label key={label}>
                        <span>{label}</span>
                        <progress max={100} value={percent(filled, of)} />
                        <small>
                          {filled} de {of}
                        </small>
                      </label>
                    ))}
                  </section>
                ))}
              </div>
            </>
          );
        }}
      </Loaded>
    </section>
  );
}
