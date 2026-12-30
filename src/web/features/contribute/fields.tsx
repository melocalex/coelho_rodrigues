import { useId, useState, type InputHTMLAttributes } from 'react';
import type { PartialDate } from '../../../shared/contracts';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  hint?: string;
}

export function TextField({ label, value, onChange, error, hint, ...input }: TextFieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={`${id}-nota`} {...input} />
      <Note id={`${id}-nota`} error={error} hint={hint} />
    </div>
  );
}

export function TextArea({ label, value, onChange, error, hint, max = 1000 }: Pick<TextFieldProps, 'label' | 'value' | 'onChange' | 'error' | 'hint'> & { max?: number }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={4} maxLength={max} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={`${id}-nota`} />
      <Note id={`${id}-nota`} error={error} hint={hint} />
    </div>
  );
}

function Note({ id, error, hint }: { id: string; error?: string | undefined; hint?: string | undefined }) {
  if (error)
    return (
      <p className="field-error" id={id}>
        {error}
      </p>
    );
  return hint ? (
    <p className="hint" id={id}>
      {hint}
    </p>
  ) : null;
}

/** `Object.entries` que não perde o tipo das chaves. */
function entriesOf<T extends string>(options: Record<T, string>): [T, string][] {
  // O TypeScript devolve `string` porque o objeto poderia ter chaves a mais; estes são literais do código.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return Object.entries(options) as [T, string][];
}

interface ChoiceProps<T extends string> {
  legend: string;
  options: Record<T, string>;
  value: T | '';
  onChange: (value: T) => void;
  error?: string | undefined;
}

export function Choice<T extends string>({ legend, options, value, onChange, error }: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>
        {entriesOf(options).map(([key, label]) => (
          <label key={key}>
            <input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {error && <p className="field-error">{error}</p>}
    </fieldset>
  );
}

const PRECISIONS: Record<PartialDate['precision'], string> = {
  exata: 'Sei o dia',
  ano: 'Só o ano',
  cerca: 'Ano aproximado',
  desconhecida: 'Não sei',
};

const toIso = (text: string): string => {
  const match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
};
const fromIso = (value: string): string => value.split('-').toReversed().join('/');
/** Põe as barras sozinho: a pessoa digita só os números. */
const mask = (text: string): string => {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
};

interface DateFieldProps {
  label: string;
  value: PartialDate;
  onChange: (value: PartialDate) => void;
  error?: string | undefined;
}

/** Data que pode ser exata, só o ano, aproximada ou desconhecida. */
export function DateField({ label, value, onChange, error }: DateFieldProps) {
  const id = useId();
  const [text, setText] = useState(value.precision === 'exata' ? fromIso(value.value) : value.value);
  const change = (precision: PartialDate['precision'], next: string) => {
    const typed = precision === 'exata' ? mask(next) : next.replace(/\D/g, '').slice(0, 4);
    setText(precision === 'desconhecida' ? '' : typed);
    if (precision === 'desconhecida') onChange({ precision, value: '' });
    else onChange({ precision, value: precision === 'exata' ? toIso(typed) : typed });
  };
  return (
    <div className="field date">
      <label htmlFor={id}>{label}</label>
      <div>
        <select aria-label={`${label}: o que você sabe`} value={value.precision} onChange={(event) => change(entriesOf(PRECISIONS)[event.target.selectedIndex]?.[0] ?? 'desconhecida', '')}>
          {Object.entries(PRECISIONS).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
        {value.precision !== 'desconhecida' && (
          <input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            placeholder={value.precision === 'exata' ? 'dd/mm/aaaa' : 'aaaa'}
            value={text}
            onChange={(event) => change(value.precision, event.target.value)}
            aria-invalid={Boolean(error)}
          />
        )}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
