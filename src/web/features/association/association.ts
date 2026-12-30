/** O que a ADVC publica hoje em coelhorodrigues.ong.br. Mudou lá? Mude aqui. */

export const BANK = [
  { label: 'Nome', value: 'Associação V Coelho' },
  { label: 'CNPJ', value: '41.246.426/0001-07' },
  { label: 'Banco', value: '001 - Banco do Brasil S.A.' },
  { label: 'Agência', value: '1110-X' },
  { label: 'Conta corrente', value: '36589-0' },
];
/** A chave PIX da ADVC é o CNPJ. Os bancos esperam só os números. */
export const PIX_KEY = '41246426000107';

const person = (id: number) => `https://www.coelhorodrigues.ong.br/familia.asp?numPessoa=${id}`;
export const DONORS = [
  { name: 'Raimundo Reis de Macêdo', href: person(5611) },
  { name: 'José Carmoberto Moreira Costa', href: person(5162) },
  { name: 'José Florêncio Coelho Filho', href: person(10_684) },
  { name: 'Wilson Nunes Martins', href: person(64) },
  { name: 'Elidio de Macedo Coelho', href: person(8458) },
  { name: 'Luiz Ayrton Santos Júnior', href: person(11_892) },
  { name: 'Sydney de Sousa Ribeiro', href: person(11_875) },
];

export const LINKS = [
  { name: 'Página da ADVC no Facebook', text: 'Fotos, avisos e conversa entre parentes.', href: 'https://www.facebook.com/groups/402484894423124' },
  { name: 'Genealogia das Famílias Sertanejas', text: 'Outras famílias do sertão de Pernambuco e do Piauí.', href: 'https://www.araujo.eti.br/araujo.asp' },
];

const ACADEMY = 'https://www.academiapiauiensedeletras.org.br';
const BLOG = 'https://www.blogdorobertoararipina.com.br';
export const NEWS = [
  { title: 'Evento reúne descendentes de Valério Coelho', text: 'Paulistana recebe o segundo encontro nacional, nos 310 anos do patriarca.', source: 'Academia Piauiense de Letras', href: `${ACADEMY}/evento-reune-descendentes-de-valerio-coelho/` },
  { title: 'Pesquisadora descobre os verdadeiros pais de Domiciana', text: 'Um documento guardado no Maranhão muda a história da família.', source: 'Blog do Roberto Araripina', href: `${BLOG}/pesquisadora-brasileira-residente-na-italia-descobre-os-verdadeiros-pais-da-esposa-de-valerio-coelho/` },
  { title: 'Descendentes criam associação e site', text: 'A ADVC nasce em 2021 para cuidar da memória da família.', source: 'Academia Piauiense de Letras', href: `${ACADEMY}/descendentes-de-valerio-coelho-criam-associacao-e-site/` },
  { title: 'Felipe Mendes recebe título de cidadania em Piracuruca', text: 'A Câmara Municipal homenageia o professor e acadêmico.', source: 'Academia Piauiense de Letras', href: `${ACADEMY}/felipe-mendes-recebe-titulo-de-cidadania-em-piracuruca/` },
  { title: 'João Gabriel Baptista é eleito desembargador', text: 'O juiz teve a maior votação para o Tribunal de Justiça do Piauí.', source: 'Web Piauí', href: 'https://www.webpiaui.com.br/localizacao/manchete-secundaria/juiz-joao-gabriel-baptista-e-eleito-novo-desembargador-do-tj/' },
  { title: 'Livro sobre a economia do Piauí ganha nova edição', text: 'Felipe Mendes lança a obra no Salão do Livro.', source: 'Academia Piauiense de Letras', href: `${ACADEMY}/academico-lanca-no-salipi-o-livro-mais-pesquisado-sobre-o-piaui/` },
  { title: 'Luiz Ayrton toma posse na Academia de Medicina do Rio', text: 'O médico e escritor entra como membro honorário.', source: 'Academia Piauiense de Letras', href: `${ACADEMY}/luiz-ayrton-toma-posse-na-academia-de-medicina-do-rio/` },
  { title: '307 anos do Capitão Valério', text: 'José Jivonildo Damasceno conta a origem do patriarca.', source: 'Blog do Roberto Araripina', href: `${BLOG}/307-anos-do-capitao-valerio-coelho-rodrigues/` },
];
