import { Link } from 'react-router';
import { useTitle } from '../../ui/use-title';

const GROUPS = [
  {
    title: 'Pesquisar',
    items: [
      { to: '/livro', name: 'Livro da genealogia', text: 'Os dez capítulos do grupo de pesquisa' },
      { to: '/registros', name: 'Registros antigos', text: 'Batismos e listas do século XVIII' },
      { to: '/locais', name: 'Mapa da família', text: 'Os caminhos e quem nasceu ou faleceu em cada lugar' },
      { to: '/aniversarios', name: 'Aniversários', text: 'Quem nasceu ou morreu em cada dia' },
      { to: '/parentesco', name: 'Como somos parentes?', text: 'O caminho entre duas pessoas' },
      { to: '/arquivos', name: 'Arquivos', text: 'Livro da genealogia e modelos' },
    ],
  },
  {
    title: 'Participar',
    items: [
      { to: '/participar/familia', name: 'Incluir minha família', text: 'Cinco passos, no celular' },
      { to: '/participar/associar', name: 'Associe-se', text: 'Entre para a ADVC' },
      { to: '/associacao#doar', name: 'Doações e pagamentos', text: 'PIX e conta da associação' },
      { to: '/associacao', name: 'A associação', text: 'Doadores, notícias e links' },
    ],
  },
  {
    title: 'Precisa de ajuda?',
    items: [
      { to: '/ajuda', name: 'Ajuda', text: 'Respostas rápidas' },
      { to: '/contato', name: 'Fale conosco', text: 'Dúvidas e sugestões' },
    ],
  },
];

export function MorePage() {
  useTitle('Mais');
  return (
    <div className="page">
      <h1>Mais</h1>
      {GROUPS.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <ul className="menu">
            {group.items.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>
                  <strong>{item.name}</strong>
                  <small>{item.text}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
