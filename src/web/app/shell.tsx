import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { ExternalLink } from '../ui/external-link';
import { Icon, type IconName } from '../ui/icon';
import { useTitle } from '../ui/use-title';
import { setMe, useMe } from './stored';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Início', icon: 'home' },
  { to: '/buscar', label: 'Buscar', icon: 'search' },
  { to: '/arvore', label: 'Árvore', icon: 'tree' },
  { to: '/historia', label: 'História', icon: 'scroll' },
  { to: '/mais', label: 'Mais', icon: 'menu' },
];

export function Shell() {
  const me = useMe();
  return (
    <>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="topbar">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width="34" height="34" />
          <span>Coelho Rodrigues</span>
        </Link>
        <nav aria-label="Principal" className="tabs">
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to} end={tab.to === '/'}>
              <Icon name={tab.icon} />
              <span>{tab.label}</span>
            </NavLink>
          ))}
        </nav>
      </header>
      {me && (
        <div className="mebar">
          <span>
            Você é <Link to={`/pessoa/${me.id}`}>{me.name}</Link>
          </span>
          <button type="button" className="linklike" onClick={() => setMe(null)}>
            Trocar
          </button>
        </div>
      )}
      <main id="conteudo">
        <Outlet />
      </main>
      <footer className="footer">
        <p>
          <strong>Versão de demonstração.</strong> As pessoas marcadas como “fictícia” foram inventadas para mostrar o site.
        </p>
        <nav aria-label="Rodapé">
          <Link to="/historia">História</Link>
          <Link to="/livro">Livro da genealogia</Link>
          <Link to="/registros">Registros</Link>
          <Link to="/locais">Mapa da família</Link>
          <Link to="/aniversarios">Aniversários</Link>
          <Link to="/arquivos">Arquivos</Link>
          <Link to="/associacao">Associação e doações</Link>
          <Link to="/participar">Participar</Link>
          <Link to="/ajuda">Ajuda</Link>
          <Link to="/contato">Fale conosco</Link>
          <Link to="/admin">Painel dos voluntários</Link>
          <ExternalLink href="https://www.coelhorodrigues.ong.br/">Site atual da ADVC</ExternalLink>
        </nav>
      </footer>
      <ScrollRestoration />
    </>
  );
}

export function LostPage() {
  useTitle('Página não encontrada');
  return (
    <section className="page narrow">
      <h1>Esta página não existe</h1>
      <p>O endereço pode ter mudado. A busca encontra qualquer pessoa pelo nome ou pelo número antigo.</p>
      <Link className="button" to="/buscar">
        Buscar uma pessoa
      </Link>
    </section>
  );
}
