import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { MONTHS } from '../../app/months';
import { api } from '../../app/api';
import { useMe, useRecent } from '../../app/stored';
import { useTexts } from '../../app/texts';
import { PersonLink } from '../../ui/person';
import { useTitle } from '../../ui/use-title';
import { SearchBox } from '../search/search-box';
import { BookIndex } from '../book/book-index';
import { Donate } from '../association/donate';
import { News } from '../association/news';
import { Flags } from './flags';
import { Patriarch } from './patriarch';

const TASKS = [
  { to: '/arvore/1', title: 'Andar pela árvore', text: 'Abra um galho de cada vez, a partir de Valério.' },
  { to: '/parentesco', title: 'Como somos parentes?', text: 'Escolha duas pessoas e veja o caminho entre elas.' },
  { to: '/registros', title: 'Ler registros antigos', text: 'Batismos e listas do século XVIII, com busca no texto.' },
  { to: '/participar/familia', title: 'Incluir minha família', text: 'Um formulário curto, em cinco passos, no celular.' },
];

export function HomePage() {
  useTitle('Início');
  const recent = useRecent();
  const me = useMe();
  const texts = useTexts('capa').fields;
  return (
    <>
      <section className="hero">
        <Flags />
        <div className="hero-text">
          <h1>{texts.titulo}</h1>
          <p>{texts.texto}</p>
          <SearchBox />
        </div>
      </section>
      <Patriarch />
      <BookIndex />
      <div className="page">
        <ul className="tasks">
          {TASKS.map((task) => (
            <li key={task.to}>
              <Link to={task.to}>
                <strong>{task.title}</strong>
                <span>{task.text}</span>
              </Link>
            </li>
          ))}
        </ul>
        {!me && (
          <p className="tip">
            Já está no acervo? Abra sua página e toque em <strong>Sou eu</strong>. O site passa a mostrar seu parentesco com cada pessoa.
          </p>
        )}
        {recent && recent.length > 0 && (
          <section>
            <h2>Vistos há pouco</h2>
            <ul className="chips">
              {recent.map((person) => (
                <li key={person.id}>
                  <Link to={`/pessoa/${person.id}`}>{person.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Anniversaries />
        <Donate />
        <section>
          <h2>Notícias</h2>
          <News limit={3} />
          <p className="actions">
            <Link to="/associacao">Mais notícias, doadores e links</Link>
          </p>
        </section>
      </div>
    </>
  );
}

function Anniversaries() {
  const [month] = useState(() => new Date().getMonth() + 1);
  const { data } = useQuery({ queryKey: ['anniversaries', month], queryFn: () => api.anniversaries(month) });
  if (!data || data.items.length === 0) return null;
  return (
    <section>
      <h2>Memória de {MONTHS[month - 1]}</h2>
      <ul className="people two">
        {data.items.slice(0, 6).map(({ person, kind, day, year }) => (
          <li key={`${person.id}-${kind}`}>
            <PersonLink person={person} label={`${kind === 'nascimento' ? 'Nasceu' : 'Faleceu'} em ${day} de ${MONTHS[month - 1]} de ${year}`} />
          </li>
        ))}
      </ul>
      <p className="actions">
        <Link to="/aniversarios">Ver por dia</Link>
      </p>
    </section>
  );
}
