import { useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { api, messageOf } from '../../app/api';
import { MONTHS } from '../../app/months';
import { PersonLink } from '../../ui/person';
import { useTitle } from '../../ui/use-title';

const DAY_MS = 86_400_000;
/** Ano bissexto: 29 de fevereiro também tem página. */
const YEAR = 2024;
const at = (text: string | null): Date => {
  const [month = 0, day = 0] = (text ?? '').split('-').map(Number);
  const date = new Date(Date.UTC(YEAR, month - 1, day));
  if (text && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) return date;
  const now = new Date();
  return new Date(Date.UTC(YEAR, now.getMonth(), now.getDate()));
};
const key = (date: Date): string => `${date.getUTCMonth() + 1}-${date.getUTCDate()}`;
const nameOf = (date: Date): string => `${date.getUTCDate()} de ${MONTHS[date.getUTCMonth()]}`;

export function AnniversariesPage() {
  useTitle('Aniversários');
  const [params, setParams] = useSearchParams();
  const date = at(params.get('dia'));
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const go = (next: Date) => setParams({ dia: key(next) }, { replace: true });
  const query = useInfiniteQuery({
    queryKey: ['anniversaries', month, day],
    queryFn: ({ pageParam }) => api.anniversaries(month, day, pageParam),
    initialPageParam: '',
    getNextPageParam: (last) => last.next,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <div className="page">
      <h1>Aniversários</h1>
      <p className="lead">Quem nasceu ou faleceu neste dia. Datas de pessoas vivas não aparecem.</p>
      <div className="daybar">
        <button type="button" className="button quiet" onClick={() => go(new Date(date.getTime() - DAY_MS))}>
          Dia anterior
        </button>
        <h2 aria-live="polite">{nameOf(date)}</h2>
        <button type="button" className="button quiet" onClick={() => go(new Date(date.getTime() + DAY_MS))}>
          Dia seguinte
        </button>
      </div>
      <div className="field">
        <label htmlFor="mes">Ir para o mês</label>
        <select id="mes" value={month} onChange={(event) => go(new Date(Date.UTC(YEAR, Number(event.target.value) - 1, 1)))}>
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
      </div>
      {query.isError && <p className="notice error">{messageOf(query.error)}</p>}
      {query.isSuccess && items.length === 0 && <p className="notice">Ninguém do acervo tem data neste dia.</p>}
      <ul className="people two">
        {items.map(({ person, kind, year }) => (
          <li key={`${person.id}-${kind}`}>
            <PersonLink person={person} label={`${kind === 'nascimento' ? 'Nasceu' : 'Faleceu'} em ${year}`} />
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <button type="button" className="button quiet" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          Mostrar mais
        </button>
      )}
      <MonthDays month={month} days={query.data?.pages[0]?.days ?? []} onPick={(picked) => go(new Date(Date.UTC(YEAR, month - 1, picked)))} />
    </div>
  );
}

/** Os dias do mês que têm alguém, para ninguém procurar às cegas. */
function MonthDays({ month, days, onPick }: { month: number; days: number[]; onPick: (day: number) => void }) {
  if (days.length === 0) return null;
  return (
    <section>
      <h2>Dias de {MONTHS[month - 1]} com alguém</h2>
      <ul className="chips">
        {days.map((day) => (
          <li key={day}>
            <button type="button" onClick={() => onPick(day)}>
              {day}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
