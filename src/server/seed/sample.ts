import type { Prisma } from '../generated/prisma/client.js';

/**
 * Pessoas FICTÍCIAS, só para mostrar o site com gerações recentes. Os números começam em 900001,
 * longe dos números reais. Nada disto entra no banco da ADVC.
 */
type Row = [number, string, 'M' | 'F', number | null, number | null, number, number | null, string?];

const PAULISTANA = 'Paulistana, Piauí, Brasil';

/** [número, nome, sexo, pai, mãe, ano de nascimento, ano de falecimento ou nulo se viva, ocupação] */
const rows: Row[] = [
  // Ramo de José Rodrigues Coelho
  [900001, 'Raimundo Coelho do Umbuzeiro', 'M', 760, null, 1782, 1851, 'Vaqueiro'],
  [900002, 'Joana Maria do Umbuzeiro', 'F', null, null, 1790, 1860],
  [900003, 'Belarmino Coelho do Umbuzeiro', 'M', 900001, 900002, 1811, 1880, 'Criador de gado'],
  [900004, 'Vitorina Coelho do Umbuzeiro', 'F', 900001, 900002, 1815, 1889],
  [900005, 'Ana Rosa da Serra', 'F', null, null, 1819, 1891],
  [900006, 'Teodoro Coelho da Serra', 'M', 900003, 900005, 1842, 1918, 'Tropeiro'],
  [900007, 'Luzia Coelho da Serra', 'F', 900003, 900005, 1846, 1922, 'Rendeira'],
  [900008, 'Francisca das Chagas Lima', 'F', null, null, 1850, 1930],
  [900009, 'Sebastião Coelho da Serra', 'M', 900006, 900008, 1874, 1949, 'Professor'],
  [900010, 'Rita Coelho da Serra', 'F', 900006, 900008, 1878, 1960, 'Parteira'],
  [900011, 'Maria Isabel Nogueira', 'F', null, null, 1881, 1963],
  [900012, 'Pedro Nogueira Coelho', 'M', 900009, 900011, 1906, 1984, 'Comerciante'],
  [900013, 'Alzira Nogueira Coelho', 'F', 900009, 900011, 1911, 1999, 'Costureira'],
  [900014, 'Severina Alves Coelho', 'F', null, null, 1912, 1990],
  [900015, 'Antônio Alves Coelho', 'M', 900012, 900014, 1938, 2015, 'Agricultor'],
  [900016, 'Lúcia Alves Coelho', 'F', 900012, 900014, 1947, null],
  [900017, 'Teresa Moura Coelho', 'F', null, null, 1945, null],
  [900018, 'Marcos Moura Coelho', 'M', 900015, 900017, 1970, null],
  [900019, 'Helena Moura Coelho', 'F', 900015, 900017, 1974, null],
  [900020, 'Clara Coelho Duarte', 'F', null, 900019, 2001, null],
  // Ramo de Anna Rodrigues de Santana
  [900030, 'Joaquim de Santana Veredas', 'M', null, 5, 1775, 1840, 'Criador de gado'],
  [900031, 'Inácia de Santana Veredas', 'F', 900030, null, 1803, 1877],
  [900032, 'Honório Veredas Santana', 'M', null, 900031, 1830, 1902, 'Ferreiro'],
  [900033, 'Quitéria Veredas Santana', 'F', 900032, null, 1861, 1940],
  [900034, 'Manuel Veredas Rocha', 'M', null, 900033, 1889, 1967, 'Carpinteiro'],
  [900035, 'Dalva Veredas Rocha', 'F', 900034, null, 1920, 2008, 'Professora'],
  [900036, 'Roberto Rocha Lins', 'M', null, 900035, 1948, null],
  [900037, 'Camila Lins Barros', 'F', 900036, null, 1979, null],
];

export const samplePeople: Omit<Prisma.PersonCreateManyInput, 'searchName'>[] = rows.map(
  ([id, name, sex, fatherId, motherId, birthYear, deathYear, occupation]) => ({
    id, name, sex, fatherId, motherId, birthYear, deathYear,
    occupation: occupation ?? null,
    birthPlace: PAULISTANA,
    deathPlace: deathYear ? PAULISTANA : null,
    living: deathYear === null,
    sample: true,
  }),
);

export const sampleUnions: Prisma.UnionCreateManyInput[] = [
  { aId: 900001, bId: 900002 },
  { aId: 900003, bId: 900005, label: '1840', place: PAULISTANA },
  { aId: 900006, bId: 900008, label: '1872', place: PAULISTANA },
  { aId: 900009, bId: 900011, label: '1904', place: PAULISTANA },
  { aId: 900012, bId: 900014, label: '1935', place: PAULISTANA },
  // Teresa está viva: esta data e este lugar não podem sair da API. Os testes conferem.
  { aId: 900015, bId: 900017, label: '1968', place: 'Lugar fictício reservado' },
];
