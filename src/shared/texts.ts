import './zod-setup.js';
import { z } from 'zod';
import { BOOK_CHAPTERS, readingMinutes } from './book.js';

/*
 * Os textos do site que o painel pode mudar. Cada seção diz seus campos, seus limites e o texto de fábrica.
 * O banco guarda só as seções editadas. O quadro de doações inteiro, com PIX e conta, não está aqui de propósito: veja AGENTS.md, Segurança.
 */

interface Field {
  label: string;
  max: number;
  /** Texto com parágrafos. Uma linha em branco separa um do outro. */
  long?: boolean;
  optional?: boolean;
  /** Aceita as marcas de `blocksOf`, em `book.ts`. */
  marks?: boolean;
  /** `fora`: endereço https de outro site. `dentro`: página deste site, como `/buscar`. */
  link?: 'fora' | 'dentro';
}
type Fields = Record<string, Field>;
type Values<F> = { [K in keyof F]: string };

interface Section<F extends Fields, I extends Fields> {
  title: string;
  /** Onde o texto aparece. */
  page: string;
  fields: F;
  /** Lista de itens. Com `fixed`, os itens mudam de texto, mas não entram nem saem. */
  item: { name: string; fields: I; fixed?: boolean } | null;
  defaults: { fields: Values<F>; items: Values<I>[] };
}
const section = <const F extends Fields, const I extends Fields>(value: Section<F, I>): Section<F, I> => value;

const donor = (nome: string, id: number) => ({ nome, endereco: `https://www.coelhorodrigues.ong.br/familia.asp?numPessoa=${id}` });
const ACADEMY = 'https://www.academiapiauiensedeletras.org.br';
const BLOG = 'https://www.blogdorobertoararipina.com.br';

export const SECTIONS = {
  capa: section({
    title: 'Capa',
    page: '/',
    fields: {
      titulo: { label: 'Título', max: 60 },
      texto: { label: 'Texto abaixo do título', max: 200 },
      valerioTitulo: { label: 'Título da parte de Valério', max: 80 },
      valerioTexto: { label: 'Texto da parte de Valério', max: 900, long: true },
    },
    item: null,
    defaults: {
      fields: {
        titulo: 'Encontre sua família',
        texto: 'Descendentes de Valério Coelho Rodrigues e Domiciana Vieira de Carvalho, do Piauí para o mundo.',
        valerioTitulo: 'Tudo começa com Valério',
        valerioTexto:
          'Ele nasceu em 1713, em Paço de Sousa, no norte de Portugal. Em 1735 já estava no Piauí. Com Domiciana Vieira de Carvalho, teve 16 filhos.\n\nMais de 73 mil pessoas estão hoje na árvore deles. Talvez você seja uma.',
      },
      items: [],
    },
  }),
  historia: section({
    title: 'História de Valério',
    page: '/historia',
    fields: { abertura: { label: 'Abertura', max: 400, long: true } },
    item: {
      name: 'Capítulo',
      fixed: true,
      fields: {
        ano: { label: 'Ano', max: 12 },
        titulo: { label: 'Título', max: 80 },
        texto: { label: 'Texto', max: 2500, long: true },
        citacao: { label: 'Citação de documento', max: 300, optional: true },
        fonte: { label: 'Fonte da citação', max: 120, optional: true },
      },
    },
    defaults: {
      fields: { abertura: 'Ele saiu de uma aldeia portuguesa, atravessou o Atlântico e criou raízes no sertão do Piauí. Mais de 73 mil pessoas estão hoje na árvore dele.' },
      items: [
        {
          ano: '1713',
          titulo: 'Um domingo em Paço de Sousa',
          texto:
            'Valério nasce em 3 de setembro, no lugar do Assento, a 30 km do Porto. Dois dias depois, o padre o batiza na igreja do mosteiro.\n\nO mosteiro já tinha uns oitocentos anos. Ali está sepultado Egas Moniz, o aio do primeiro rei de Portugal. No adro da mesma igreja repousam quase todos os antepassados de Valério.',
          citacao: 'Valério filho de Domingos Coelho e de sua mulher Agueda Rodrigues do lugar do Assento',
          fonte: 'Registro de batismo, 1713',
        },
        {
          ano: '1730',
          titulo: 'Um oceano no meio',
          texto:
            'Ninguém sabe o dia em que ele partiu. Os relatos falam do começo da década de 1730.\n\nA primeira prova de Valério no Brasil é de 29 de março de 1735. Ele é o padrinho de Alexandre, filho de Maria, uma mulher escravizada. O livro ficou esquecido em Teresina até 2021.',
          citacao: 'Padrinhos Valério Coelho e Antônia Vieira solteira',
          fonte: 'Livro de batismos de Oeiras, 1735',
        },
        {
          ano: '1745',
          titulo: 'Domiciana e o sertão do Canindé',
          texto:
            'Domiciana Vieira de Carvalho nasceu ali mesmo, na ribeira do Canindé. Foi batizada em 1728, na fazenda da Volta.\n\nEles se casaram por volta de 1745. Ele tinha pouco mais de 30 anos; ela, entre 15 e 17. Ninguém achou o registro do casamento. As idades dos filhos contam a história.',
          citacao: '',
          fonte: '',
        },
        {
          ano: '1763',
          titulo: 'Dezesseis filhos na fazenda do Paulista',
          texto:
            'Foram oito homens e oito mulheres. Quinze deixaram descendentes, e daí vem a família de hoje. A fazenda do Paulista deu origem à cidade de Paulistana.\n\nAs fazendas de gado cresceram com o trabalho de pessoas escravizadas. Os livros da igreja guardam o nome de algumas: Maria Rodrigues e Anna, vindas de Angola, Theodozia, e os filhos Euzebio, Maximiniano e Florêncio. Elas também fazem parte desta história.',
          citacao: '',
          fonte: '',
        },
        {
          ano: 'Hoje',
          titulo: 'A família se reencontra',
          texto:
            'Em 2013, os descendentes festejam em Paulistana os 300 anos de Valério. Em 2021 nasce a ADVC, a associação que cuida desta memória.\n\nEm 2022, Ivonete Paixão acha no Maranhão um processo de 1793. Ele prova quem eram os pais de Domiciana. A história continua aberta, e a próxima descoberta pode ser sua.',
          citacao: '',
          fonte: '',
        },
      ],
    },
  }),
  livro: section({
    title: 'Livro da genealogia',
    page: '/livro',
    fields: { abertura: { label: 'Abertura', max: 400, long: true } },
    item: {
      name: 'Capítulo',
      fields: {
        titulo: { label: 'Título', max: 120 },
        resumo: { label: 'Resumo', max: 400, long: true },
        texto: { label: 'Texto completo', max: 60_000, long: true, marks: true, optional: true },
      },
    },
    defaults: {
      fields: { abertura: 'O trabalho do Grupo de Genealogia Valério Coelho Rodrigues, capítulo por capítulo. Leia o resumo e abra o que interessar.' },
      items: BOOK_CHAPTERS,
    },
  }),
  associacao: section({
    title: 'Associação',
    page: '/associacao',
    fields: {
      apresentacao: { label: 'Apresentação', max: 900, long: true },
      objetivos: { label: 'Objetivos, um por parágrafo', max: 900, long: true },
      endereco: { label: 'Endereço e telefone', max: 200 },
      agradecimento: { label: 'Texto dos doadores', max: 200 },
      patrocinio: { label: 'Texto dos patrocinadores', max: 300 },
    },
    item: null,
    defaults: {
      fields: {
        apresentacao: 'A Associação dos Descendentes de Valério Coelho (ADVC) fica em Paulistana, no Piauí. Ela organiza os encontros, mantém a árvore e apoia livros sobre a família.',
        objetivos:
          'Reunir os descendentes em encontros nacionais e regionais.\n\nDivulgar as datas e os fatos da história da família.\n\nApoiar livros e artigos de genealogia.\n\nManter a árvore em dia.\n\nTirar do papel o Memorial Valério Coelho Rodrigues.',
        endereco: 'Rua Joaquim Macedo, 526, Lagoa, Paulistana-PI, CEP 64750-000. Telefone: (89) 99406-7390.',
        agradecimento: 'Obrigado a quem ajuda a manter esta memória.',
        patrocinio: 'Anuncie aqui a sua empresa e torne-se também um colaborador deste site.',
      },
      items: [],
    },
  }),
  noticias: section({
    title: 'Notícias',
    page: '/associacao',
    fields: {},
    item: {
      name: 'Notícia',
      fields: {
        titulo: { label: 'Título', max: 120 },
        texto: { label: 'Resumo', max: 240 },
        fonte: { label: 'Quem publicou', max: 80 },
        endereco: { label: 'Endereço', max: 400, link: 'fora' },
      },
    },
    defaults: {
      fields: {},
      items: [
        { titulo: 'Evento reúne descendentes de Valério Coelho', texto: 'Paulistana recebe o segundo encontro nacional, nos 310 anos do patriarca.', fonte: 'Academia Piauiense de Letras', endereco: `${ACADEMY}/evento-reune-descendentes-de-valerio-coelho/` },
        { titulo: 'Pesquisadora descobre os verdadeiros pais de Domiciana', texto: 'Um documento guardado no Maranhão muda a história da família.', fonte: 'Blog do Roberto Araripina', endereco: `${BLOG}/pesquisadora-brasileira-residente-na-italia-descobre-os-verdadeiros-pais-da-esposa-de-valerio-coelho/` },
        { titulo: 'Descendentes criam associação e site', texto: 'A ADVC nasce em 2021 para cuidar da memória da família.', fonte: 'Academia Piauiense de Letras', endereco: `${ACADEMY}/descendentes-de-valerio-coelho-criam-associacao-e-site/` },
        { titulo: 'Felipe Mendes recebe título de cidadania em Piracuruca', texto: 'A Câmara Municipal homenageia o professor e acadêmico.', fonte: 'Academia Piauiense de Letras', endereco: `${ACADEMY}/felipe-mendes-recebe-titulo-de-cidadania-em-piracuruca/` },
        { titulo: 'João Gabriel Baptista é eleito desembargador', texto: 'O juiz teve a maior votação para o Tribunal de Justiça do Piauí.', fonte: 'Web Piauí', endereco: 'https://www.webpiaui.com.br/localizacao/manchete-secundaria/juiz-joao-gabriel-baptista-e-eleito-novo-desembargador-do-tj/' },
        { titulo: 'Livro sobre a economia do Piauí ganha nova edição', texto: 'Felipe Mendes lança a obra no Salão do Livro.', fonte: 'Academia Piauiense de Letras', endereco: `${ACADEMY}/academico-lanca-no-salipi-o-livro-mais-pesquisado-sobre-o-piaui/` },
        { titulo: 'Luiz Ayrton toma posse na Academia de Medicina do Rio', texto: 'O médico e escritor entra como membro honorário.', fonte: 'Academia Piauiense de Letras', endereco: `${ACADEMY}/luiz-ayrton-toma-posse-na-academia-de-medicina-do-rio/` },
        { titulo: '307 anos do Capitão Valério', texto: 'José Jivonildo Damasceno conta a origem do patriarca.', fonte: 'Blog do Roberto Araripina', endereco: `${BLOG}/307-anos-do-capitao-valerio-coelho-rodrigues/` },
      ],
    },
  }),
  doadores: section({
    title: 'Doadores',
    page: '/associacao',
    fields: {},
    item: { name: 'Doador', fields: { nome: { label: 'Nome', max: 100 }, endereco: { label: 'Página da pessoa', max: 400, link: 'fora', optional: true } } },
    defaults: {
      fields: {},
      items: [
        donor('Raimundo Reis de Macêdo', 5611),
        donor('José Carmoberto Moreira Costa', 5162),
        donor('José Florêncio Coelho Filho', 10_684),
        donor('Wilson Nunes Martins', 64),
        donor('Elidio de Macedo Coelho', 8458),
        donor('Luiz Ayrton Santos Júnior', 11_892),
        donor('Sydney de Sousa Ribeiro', 11_875),
      ],
    },
  }),
  links: section({
    title: 'Links',
    page: '/associacao',
    fields: {},
    item: { name: 'Link', fields: { nome: { label: 'Nome', max: 100 }, texto: { label: 'Descrição', max: 200 }, endereco: { label: 'Endereço', max: 400, link: 'fora' } } },
    defaults: {
      fields: {},
      items: [
        { nome: 'Página da ADVC no Facebook', texto: 'Fotos, avisos e conversa entre parentes.', endereco: 'https://www.facebook.com/groups/402484894423124' },
        { nome: 'Genealogia das Famílias Sertanejas', texto: 'Outras famílias do sertão de Pernambuco e do Piauí.', endereco: 'https://www.genealogiapernambucana.com.br/' },
      ],
    },
  }),
  ajuda: section({
    title: 'Ajuda',
    page: '/ajuda',
    fields: {},
    item: {
      name: 'Pergunta',
      fields: {
        pergunta: { label: 'Pergunta', max: 120 },
        resposta: { label: 'Resposta', max: 900, long: true },
        pagina: { label: 'Página deste site para abrir', max: 120, link: 'dentro', optional: true },
        botao: { label: 'Texto do link', max: 60, optional: true },
      },
    },
    defaults: {
      fields: {},
      items: [
        { pergunta: 'Como acho um parente?', resposta: 'Digite um nome e um sobrenome na busca. Acentos não fazem diferença. O número antigo da pessoa também funciona.', pagina: '/buscar', botao: 'Ir para a busca' },
        { pergunta: 'Não achei minha família. E agora?', resposta: 'Procure um avô ou bisavô. Se ele estiver no acervo, inclua sua família a partir dele.', pagina: '/participar/familia', botao: 'Incluir minha família' },
        { pergunta: 'Como descubro meu parentesco com alguém?', resposta: 'Abra sua página e toque em Sou eu. Depois abra a página de qualquer pessoa. O parentesco aparece no alto.', pagina: '/parentesco', botao: 'Comparar duas pessoas' },
        { pergunta: 'Achei um erro. Como corrijo?', resposta: 'Abra a página da pessoa e toque em Corrigir. Um voluntário confere antes de mudar.', pagina: '/buscar', botao: 'Achar a pessoa' },
        { pergunta: 'Por que algumas pessoas não mostram datas?', resposta: 'Elas estão vivas. O site mostra só o nome e a família de quem está vivo.', pagina: '/contato', botao: 'Falar sobre meus dados' },
        { pergunta: 'O que significa “Provável” ou “Incerto”?', resposta: 'É a força da prova. Toque no fato para ver a fonte. Quando as fontes discordam, o site mostra todas.', pagina: '/pessoa/1', botao: 'Ver um exemplo' },
      ],
    },
  }),
};

export type SectionId = keyof typeof SECTIONS;
export type Texts = { [K in SectionId]: (typeof SECTIONS)[K]['defaults'] };
export const DEFAULT_TEXTS: Texts = {
  capa: SECTIONS.capa.defaults,
  historia: SECTIONS.historia.defaults,
  livro: SECTIONS.livro.defaults,
  associacao: SECTIONS.associacao.defaults,
  noticias: SECTIONS.noticias.defaults,
  doadores: SECTIONS.doadores.defaults,
  links: SECTIONS.links.defaults,
  ajuda: SECTIONS.ajuda.defaults,
};
/** O mesmo conteúdo sem saber de qual seção: é o que o editor e o banco manipulam. */
export interface AnyContent {
  fields: Record<string, string>;
  items: Record<string, string>[];
}
export interface AnySection {
  title: string;
  page: string;
  fields: Fields;
  item: { name: string; fields: Fields; fixed?: boolean } | null;
  defaults: AnyContent;
}

export const isSectionId = (id: string): id is SectionId => Object.hasOwn(SECTIONS, id);
export const sectionOf = (id: SectionId): AnySection => SECTIONS[id];
/** Os ids na ordem do painel. */
export const SECTION_IDS = Object.keys(SECTIONS).filter(isSectionId);

/** O livro é grande. Ele tem rota própria, para não pesar na abertura de toda página. */
export type LightSection = Exclude<SectionId, 'livro'>;
export const LIGHT_IDS = SECTION_IDS.filter((id): id is LightSection => id !== 'livro');
export const bookIndexSchema = z.object({ items: z.array(z.object({ titulo: z.string(), resumo: z.string(), minutes: z.number() })) });
export const bookIndex = (items: Texts['livro']['items']): z.infer<typeof bookIndexSchema> => ({
  items: items.map(({ titulo, resumo, texto }) => ({ titulo, resumo, minutes: readingMinutes(texto) })),
});

/** Os parágrafos de um texto longo. */
export const paragraphs = (text: string): string[] => text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);

function fieldSchema(field: Field) {
  const text = z.string().trim().max(field.max, `Use até ${field.max} letras.`);
  return text.superRefine((value, context) => {
    const issue = (message: string) => context.addIssue({ code: 'custom', message });
    if (!value) return field.optional ? undefined : issue('Preencha este campo.');
    // Sem esta regra, um `javascript:` salvo aqui rodaria no aparelho de quem tocasse no link.
    if (field.link === 'fora' && !(value.startsWith('https://') && URL.canParse(value))) return issue('Cole o endereço completo, com https://.');
    if (field.link === 'dentro' && !/^\/(?!\/)[\w/#?=&-]*$/.test(value)) return issue('Comece com uma barra. Exemplo: /buscar');
    return undefined;
  });
}
const objectOf = (fields: Fields) => z.strictObject(Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, fieldSchema(field)])));

const MAX_ITEMS = 60;
export function contentSchema(id: SectionId) {
  const { fields, item, defaults } = sectionOf(id);
  const list = z.array(objectOf(item?.fields ?? {}));
  const size = defaults.items.length;
  return z.strictObject({ fields: objectOf(fields), items: !item || item.fixed ? list.length(size) : list.max(MAX_ITEMS, `Use até ${MAX_ITEMS} itens.`) });
}
