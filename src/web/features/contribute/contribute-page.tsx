import { Link } from 'react-router';
import { useTitle } from '../../ui/use-title';

const WAYS = [
  { to: '/participar/familia', title: 'Incluir minha família', text: 'Cinco passos. Você precisa de um parente que já esteja no acervo.' },
  { to: '/buscar', title: 'Corrigir uma informação', text: 'Ache a pessoa e toque em Corrigir na página dela.' },
  { to: '/participar/associar', title: 'Associar-se à ADVC', text: 'Apoie os encontros e a pesquisa. A resposta vem por e-mail.' },
];

export function ContributePage() {
  useTitle('Participar');
  return (
    <div className="page narrow">
      <h1>Participar</h1>
      <p className="lead">A árvore cresce com o que cada família lembra. Voluntários conferem tudo antes de publicar.</p>
      <ul className="tasks stacked">
        {WAYS.map((way) => (
          <li key={way.to}>
            <Link to={way.to}>
              <strong>{way.title}</strong>
              <span>{way.text}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2>O que o site mostra de quem está vivo</h2>
      <p>Só o nome e a família. Data, lugar, profissão e notas ficam ocultos na página, na busca e nos arquivos baixados.</p>
    </div>
  );
}
