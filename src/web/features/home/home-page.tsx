import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../app/api';
import { useMe, useRecent } from '../../app/stored';
import { PersonLink } from '../../ui/person';
import { useTitle } from '../../ui/use-title';
import { SearchBox } from '../search/search-box';
import { Landscape } from './landscape';

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const TASKS = [
  { to: '/parentesco', title: 'Como somos parentes?', text: 'Escolha duas pessoas e veja o caminho entre elas.' },
  { to: '/registros', title: 'Ler registros antigos', text: 'Batismos e listas do século XVIII, com busca no texto.' },
  { to: '/participar/familia', title: 'Incluir minha família', text: 'Um formulário curto, em cinco passos, no celular.' },
];

export function HomePage() {
  useTitle('Início');
  const recent = useRecent();
  const me = useMe();
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>Encontre sua família</h1>
          <p>Descendentes de Valério Coelho Rodrigues e Domiciana Vieira de Carvalho, do Piauí para o mundo.</p>
          <SearchBox />
        </div>
        <Landscape />
      </section>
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
      </div>
      <section className="story">
        <div className="page">
          <h2>Tudo começa em Paço de Sousa</h2>
          <p>
            Valério nasceu em 1713, no norte de Portugal. Em 1735 ele já estava no Piauí. Com Domiciana, nascida em Oeiras, teve 16 filhos. O acervo da ADVC reúne hoje mais de 73 mil pessoas. Esta demonstração mostra uma pequena parte.
          </p>
          <p className="actions">
            <Link className="button sun" to="/pessoa/1">
              Conhecer Valério
            </Link>
            <Link className="button ghost" to="/historia">
              Ler a história
            </Link>
          </p>
        </div>
      </section>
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
    </section>
  );
}
