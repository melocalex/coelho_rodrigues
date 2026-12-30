import type { Prisma } from '../generated/prisma/client.js';

/** Transcrições como publicadas no site da ADVC. A grafia é a do documento: não corrija. */
type RecordSeed = Omit<Prisma.RecordCreateManyInput, 'searchText'> & { people: [id: number, role: string][] };

const PAULISTA = 'Fazenda do Paulista, Piauí, Brasil';
const VIA_ADVC = 'Transcrição publicada no site da ADVC.';

export const records: RecordSeed[] = [
  {
    id: 1, title: 'Batismo de Valério', kind: 'Batismo', year: 1713, place: 'Paço de Sousa, Penafiel, Porto, Portugal',
    summary: 'Valério nasce em 3 de setembro de 1713 e é batizado dois dias depois.',
    transcription: 'Valério filho de Domingos Coelho e de sua mulher Agueda Rodrigues do lugar do Assento nasceo aos três dias do mês de Setembro do anno de mil setecentos e treze foi baptizado nessa Igreja Parochial de seus pais aos cinco dias do dito mês, por mim Manuel Pinto Rebêllo Coadjutor desta Igreja; foram padrinhos o Licenciado Manuel de Souza e Maria filha da família de João Martins e de sua mulher Catharina de Souza, fregueses dessa Igreja e moradores no dito lugar do Assento. Testemunhas Luis da Silva e Thereza, Solteira.',
    source: `Registro de batismo da Igreja de São Salvador de Paço de Sousa. ${VIA_ADVC}`,
    people: [[1, 'Batizado'], [11853, 'Pai'], [11854, 'Mãe']],
  },
  {
    id: 2, title: 'Batismo de Domiciana', kind: 'Batismo', year: 1728, place: 'Fazenda da Volta, Piauí, Brasil',
    summary: 'Domiciana é batizada na fazenda da Volta. O padrinho é o capitão-mor Manoel do Rego Monteiro.',
    transcription: 'Em 18 de Mayo de 1728 no Canindé fazenda da Volta aonde disse Missa o Reverendo Antônio Rodrigues Tavares de licença minha baptizou, e pos S. Oleos a Inocente Dimiciana filha legítima de Hilario Vieyra de Carvalho, e de sua mulher Maria da Incarnação, P.P. o Capitam mor Manoel do Rego Monteiro, em verdade do que mandei fazer este assento em que me assino. Thome Carvalho e Silva – Vigário',
    source: `Livro de Batismos de Oeiras, 1704–1735. Pesquisa de José Ernandes, julho de 2021. ${VIA_ADVC}`,
    people: [[2, 'Batizada'], [25481, 'Pai'], [25482, 'Mãe']],
  },
  {
    id: 3, title: 'Batismo de Alexandre, filho de Maria', kind: 'Batismo', year: 1735, place: 'Saco do Riacho Seco, Piauí, Brasil',
    summary: 'Maria, mulher escravizada por Hilário Vieira, batiza o filho Alexandre. Valério é o padrinho. É a prova mais antiga dele no Brasil.',
    transcription: 'Aos vinte e nove de março de mil cete sentos e trinta e cinco no Saco do Riacho Seco baptizei e pus os Santos Oleos a Alexandre filho natural de Maria escrava de Ilário Vieira. Padrinhos Valério Coelho e Antônia Vieira solteira, em verdade do que fiz este assento que assigno, dia, era ut supra. Reverendo Coadjutor André da Silva',
    source: `Livro de Batismos de Oeiras, 1704–1735. Pesquisa de Francisco Antônio de Alencar e Reginaldo Miranda, 2021. ${VIA_ADVC}`,
    people: [[1, 'Padrinho']],
  },
  {
    id: 4, title: 'Batismo de Domiciana, a filha', kind: 'Batismo', year: 1759, place: PAULISTA,
    summary: 'Domiciana, filha de Valério e Domiciana, é batizada na fazenda do Paulista.',
    transcription: 'Aos desanove dias do mês de julho de mil setecentos e cincoenta e nove anos na fazenda do Paulista Ribeira do Canindé o Revendo Padre José de Figueredo da companhia de Jesus andando em desobriga com licença minha batizou solenemente e pós os santos oelos a Domiciana filha legitima de Valério Rodrigues Coelho e de sua mulher Domiciana Vieira: foi padrinho Ilario Vieira de Carvalho solteiro todos desta freguesia, do que para constar fiz este assento que assinei O vigário encomendado Francisco Rodrigues Fontes',
    source: `Assento copiado no processo de genere de 1793. ${VIA_ADVC}`,
    people: [[9182, 'Batizada'], [1, 'Pai'], [2, 'Mãe']],
  },
  {
    id: 5, title: 'Moradores da fazenda do Paulista', kind: 'Lista de moradores', year: 1763, place: PAULISTA,
    summary: 'O vigário de Oeiras lista os moradores das fazendas. Só quatro filhos do casal aparecem.',
    transcription: 'Fazenda do Paulista e Carnaíbas\nValério Coelho Rodrigues\nDomiciana Vieira, mulher\nGertrudes, filha\nAnna, filha\nJosé, filho\nValério, filho',
    source: `Relação do vigário Dionízio José de Aguiar, 29 de maio de 1763. ${VIA_ADVC}`,
    people: [[1, 'Morador'], [2, 'Moradora'], [11605, 'Filha'], [5, 'Filha'], [760, 'Filho'], [3545, 'Filho']],
  },
  {
    id: 6, title: 'Batismo de Euzebio, filho de Maria Rodrigues', kind: 'Batismo', year: 1767, place: PAULISTA,
    summary: 'Maria Rodrigues, mulher angolana escravizada por Valério, batiza o filho Euzebio, de quatro meses.',
    transcription: 'Aos três de agosto de mil setecentos secenta e sete na Fazenda do Paulista Ribeira do Canindé, batizei solenemente e pus os santos óleos a Euzebio filho de Maria Rodrigues preta angolla solteira, escrava de Valério Coelho Rodrigues, pai incógnito. Forão padrinhos Thomas Francisco solteiro e Helena Rodrigues cazada, todos moradores na dita ribeira, de quatro mezes de nascido, e do que para constar mandei fazer este assento que assigno. O Vigário Dionizio José de Aguiar',
    source: `Livro de batismos da freguesia de Oeiras. ${VIA_ADVC}`,
    people: [[1, 'Escravizador']],
  },
  {
    id: 7, title: 'Batismo de Florêncio, filho de Theodozia', kind: 'Batismo', year: 1768, place: PAULISTA,
    summary: 'Theodozia, mulher escravizada por Valério, batiza o filho Florêncio.',
    transcription: 'Aos dezenove de setembro de mil setecentos e secenta e oito, na Fazenda do Paulista batizei solemnementee pus os santos óleos a Florêncio, filho de Theodozia mulata solteira escrava de Valério Coelho Roiz. Forão padrinhos José Roiz Coelho, e Anna Roiz cazada moradores na dita fazenda, e do que para constar mandei fazer este assento que assino. O Vigário Dionizio José de Aguiar',
    source: `Livro de batismos da freguesia de Oeiras. ${VIA_ADVC}`,
    people: [[1, 'Escravizador']],
  },
  {
    id: 8, title: 'Batismo de Maximiniano, filho de Anna', kind: 'Batismo', year: 1773, place: PAULISTA,
    summary: 'Anna, mulher angolana escravizada por Valério, batiza o filho Maximiniano. Dois filhos de Valério são os padrinhos.',
    transcription: 'Aos quinze de outubro de mil sete centos e setenta e três na Fazenda do Paulista cabeceiras do Canindé baptizei soelemnemente e pus os santos óleos a Maximiniano filho de Anna preta Angolla solteira escrava de Valerio Coelho Rodrigues Pai incógnito; Forão Padrinhos Valerio Coelho Rodrigues moço, e sua irmã Thereza Rodrigues moradores na dita fazenda de três dias de nascido; do que para constar fiz este assento que assino. O Vigario Dionizio Joze de Aguiar',
    source: `Livro de batismos da freguesia de Oeiras. ${VIA_ADVC}`,
    people: [[1, 'Escravizador'], [3545, 'Padrinho'], [10756, 'Madrinha']],
  },
  {
    id: 9, title: 'Batismo de Joaquim, neto de Valério', kind: 'Batismo', year: 1779, place: 'Capela de Nossa Senhora dos Humildes, Piauí, Brasil',
    summary: 'Joaquim, filho de Gertrudes, é batizado. Os avós Valério e Domiciana são os padrinhos.',
    transcription: 'Aos vinte e oito dias do mês de agosto de mil setecentos e setenta e nove anos, em desobriga, o padre Custódio Vieira de Carvalho, de minha licença, na Capela de Nossa Senhora dos Humildes, batizou solenemente e pôs os santos óleos a Joaquim, filho legítimo de José Ferreira de Carvalho e de Gertrudes Rodrigues, foram padrinhos Valério Coelho Rodrigues e Domiciana Vieira, todos desta Freguesia, e para constar mandei fazer este Assento que assino. O Vigário Dionísio José de Aguiar',
    source: `Livro de batismos da freguesia de Oeiras. ${VIA_ADVC}`,
    people: [[1, 'Padrinho e avô'], [2, 'Madrinha e avó'], [11605, 'Mãe']],
  },
  // Fictício e nunca visível: Teresa está viva. Os testes provam que ele não sai por nenhum caminho.
  {
    id: 900001, title: 'Casamento fictício de Antônio e Teresa', kind: 'Casamento', year: 1968, place: 'Lugar fictício reservado',
    summary: 'Registro inventado para os testes.', transcription: 'Registro inventado para os testes de privacidade.', source: 'Inventado.',
    people: [[900015, 'Noivo'], [900017, 'Noiva']],
  },
];
