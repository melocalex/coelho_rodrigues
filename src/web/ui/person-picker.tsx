import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import type { PersonSummary } from '../../shared/contracts';
import { api } from '../app/api';
import { PersonBody } from './person';
import { useDebounced } from './use-debounced';

interface Props {
  label: string;
  value: PersonSummary | null;
  onChange: (person: PersonSummary | null) => void;
  error?: string | undefined;
}

/** Escolhe alguém que já está no acervo. Mostra opções enquanto a pessoa digita. */
export function PersonPicker({ label, value, onChange, error }: Props) {
  const id = useId();
  const [text, setText] = useState('');
  const term = useDebounced(text.trim());
  const query = useQuery({
    queryKey: ['picker', term],
    queryFn: () => api.search(term, 'nome', undefined, 6),
    enabled: term.length >= 2 && !value,
  });
  if (value)
    return (
      <div className="field">
        <span className="label">{label}</span>
        <div className="picked">
          <span className="person">
            <PersonBody person={value} />
          </span>
          <button type="button" className="linklike" onClick={() => onChange(null)}>
            Trocar
          </button>
        </div>
      </div>
    );
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        placeholder="Digite o nome ou o número"
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-erro` : undefined}
      />
      {error && (
        <p className="field-error" id={`${id}-erro`}>
          {error}
        </p>
      )}
      {query.data && (
        <ul className="options">
          {query.data.items.map((person) => (
            <li key={person.id}>
              <button type="button" className="person" onClick={() => onChange(person)}>
                <PersonBody person={person} />
              </button>
            </li>
          ))}
          {query.data.items.length === 0 && <li className="empty">Ninguém com esse nome. Tente só o primeiro nome.</li>}
        </ul>
      )}
    </div>
  );
}
