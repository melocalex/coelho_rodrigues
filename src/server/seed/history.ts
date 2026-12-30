import type { Prisma } from '../generated/prisma/client.js';

type PersonSeed = Omit<Prisma.PersonCreateManyInput, 'searchName'>;

/** Pessoas reais, todas do século XVIII ou antes. Fonte: coelhorodrigues.ong.br, em dezembro de 2026. */

const PORTUGAL = 'Paço de Sousa, Penafiel, Porto, Portugal';

/** [número, nome, sexo, pai, mãe, nascimento, falecimento]. Data completa, ano ou “cerca de”. */
type Row = [number, string, 'M' | 'F', number | null, number | null, string | null, string | null];

const portuguese: Row[] = [
  [11865, 'Antonio Coelho', 'M', null, null, null, null],
  [11866, 'Cesíllia Soares', 'F', null, null, null, null],
  [11867, 'Francisco Dias', 'M', null, null, 'cerca de 1600', '1659-11-14'],
  [11868, 'Izabel Gaspar', 'F', null, null, '1592', '1665-01-26'],
  [11869, 'Pero Ferreira', 'M', null, null, null, null],
  [11870, 'Maria de Sousa', 'F', null, null, null, null],
  [11871, 'Gaspar Vieira', 'M', null, null, null, '1654-09-30'],
  [11872, 'Maria Ribeiro', 'F', null, null, null, null],
  [11863, 'Gonçalo Gonçalves', 'M', null, null, null, null],
  [57371, 'Maria Antonia', 'F', null, null, null, null],
  [11864, 'Antônio Gonçalves', 'M', null, null, null, '1685-08-07'],
  [57378, 'Margarida Miguel', 'F', null, null, null, null],
  [11859, 'Pero Coelho', 'M', 11865, 11866, null, '1684-02-20'],
  [11860, 'Domingas de Azevedo', 'F', 11867, 11868, 'cerca de 1630', '1700-12-09'],
  [11861, 'Manoel Ferreira', 'M', 11869, 11870, null, null],
  [11862, 'Catharina Ribeiro', 'F', 11871, 11872, null, '1694-11-16'],
  [11857, 'Bento Rodrigues', 'M', 11863, 57371, '1643-12-13', '1701-06-30'],
  [11858, 'Izabel Antonia', 'F', 11864, 57378, null, '1705-01-15'],
  [11855, 'Francisco Coelho', 'M', 11859, 11860, '1656-06-03', '1710-01-07'],
  [11856, 'Maria Ferreira', 'F', 11861, 11862, '1662-12-17', '1734-11-07'],
  [11853, 'Domingos Coelho', 'M', 11855, 11856, '1683-02-14', '1721-02-17'],
  [11854, 'Águeda Rodrigues', 'F', 11857, 11858, '1680-02-18', null],
  [24823, 'Maria Coelho Rodrigues', 'F', 11853, 11854, '1709-08-14', null],
  [24824, 'Josefa Coelho Rodrigues', 'F', 11853, 11854, '1711-04-15', null],
  [24825, 'Ana Coelho Rodrigues', 'F', 11853, 11854, '1716-07-26', null],
  [24826, 'Manoel Coelho Rodrigues', 'M', 11853, 11854, '1721-05-06', null],
  [25481, 'Hilário Vieira de Carvalho', 'M', null, null, null, null],
  [25482, 'Maria do Rego Monteiro', 'F', null, null, null, null],
];

/** Os 16 filhos de Valério e Domiciana, na ordem do acervo. */
const children: Row[] = [
  [5, 'Anna Rodrigues de Santana', 'F', 1, 2, 'entre 1745 e 1746', null],
  [11605, 'Gertrudes Rodrigues de Santana', 'F', 1, 2, 'entre 1746 e 1748', null],
  [3545, 'Valério Coelho Rodrigues Filho', 'M', 1, 2, 'entre 1747 e 1750', null],
  [760, 'José Rodrigues Coelho', 'M', 1, 2, 'entre 1750 e 1752', null],
  [8946, 'Estêvão Coelho Rodrigues', 'M', 1, 2, 'entre 1751 e 1754', null],
  [17, 'Maria Rodrigues de Santana', 'F', 1, 2, 'entre 1753 e 1755', null],
  [3541, 'Josefa Rodrigues de Santana', 'F', 1, 2, 'entre 1754 e 1755', null],
  [9280, 'Ignácio Rodrigues Coelho', 'M', 1, 2, 'entre 1755 e 1756', null],
  [4961, 'Lourenço Rodrigues Coelho', 'M', 1, 2, 'entre 1756 e 1757', null],
  [9283, 'Águida Rodrigues de Santana', 'F', 1, 2, 'entre 1757 e 1758', null],
  [9182, 'Domiciana Rodrigues de Santana', 'F', 1, 2, 'entre 1758 e 1759', '1833-09-24'],
  [10756, 'Tereza Rodrigues de Jesus', 'F', 1, 2, 'entre 1759 e 1760', null],
  [11852, 'José Teobaldo Coelho Rodrigues', 'M', 1, 2, 'entre 1760 e 1766', null],
  [11840, 'Dionísia Rodrigues de Santana', 'F', 1, 2, 'entre 1760 e 1766', null],
  [643, 'Manoel Rodrigues Coelho', 'M', 1, 2, '1767', null],
  [11642, 'Florêncio Coelho Rodrigues', 'M', 1, 2, '1769-10-01', null],
];

function dates(kind: 'birth' | 'death', text: string | null): Partial<PersonSeed> {
  if (!text) return {};
  const year = Number(text.match(/\d{4}/)?.[0]);
  const exact = /^\d{4}-\d{2}-\d{2}$/.test(text);
  return {
    [`${kind}Year`]: year,
    ...(exact ? { [`${kind}Date`]: text } : {}),
    ...(exact || /^\d{4}$/.test(text) ? {} : { [`${kind}Label`]: text }),
  };
}

const toPerson = ([id, name, sex, fatherId, motherId, birth, death]: Row): PersonSeed => ({
  id,
  name,
  sex,
  fatherId,
  motherId,
  living: false,
  ...dates('birth', birth),
  ...dates('death', death),
});

const extra: Record<number, Partial<PersonSeed>> = {
  9280: { nickname: 'Inácio do Jacaré' },
  11852: { occupation: 'Irmão leigo', notes: 'É o único dos filhos sem descendentes. O acervo o cita como jesuíta leigo. Os pesquisadores acreditam que ele era de outra ordem, porque os jesuítas já tinham sido expulsos do Brasil.' },
  11642: { occupation: 'Comandante' },
  11853: { birthPlace: PORTUGAL },
};

const allPeople: PersonSeed[] = [
  ...portuguese.map(toPerson),
  {
    id: 1, name: 'Valério Coelho Rodrigues', sex: 'M', living: false, fatherId: 11853, motherId: 11854,
    birthDate: '1713-09-03', birthYear: 1713, birthPlace: PORTUGAL,
    deathYear: 1782, deathLabel: '1782 ou 1783', deathPlace: 'Paulistana, Piauí, Brasil',
    familySearchId: 'LJRP-L7R', occupation: 'Criador de gado e juiz ordinário em Oeiras',
    notes: 'Nasceu no lugar do Assento, perto do mosteiro de Paço de Sousa. Já estava no Piauí em março de 1735, quando foi padrinho de um batismo. Teve fazendas de gado no Piauí e em Pernambuco, mantidas com trabalho de pessoas escravizadas. Com Domiciana, teve 16 filhos. Catorze ficaram na região de Paulistana, Conceição do Canindé e Jaicós.',
  },
  {
    id: 2, name: 'Domiciana Vieira de Carvalho', sex: 'F', living: false, fatherId: 25481, motherId: 25482,
    birthYear: 1728, birthPlace: 'Oeiras, Piauí, Brasil', deathYear: 1781, familySearchId: 'G4PZ-FJ4',
    notes: 'Foi batizada na fazenda da Volta, na ribeira do Canindé. Até 2022, os livros davam outros pais para ela. A genealogista Ivonete Paixão achou a resposta em um processo de 1793, guardado no Maranhão.',
  },
  ...children.map((row, i) => ({ ...toPerson(row), birthOrder: i + 1 })),
];

export const historicPeople = allPeople.map((person) => ({ ...person, ...extra[person.id] }));

export const unions: Prisma.UnionCreateManyInput[] = [
  { aId: 1, bId: 2, label: 'provavelmente entre 1743 e 1745', place: 'Piauí, Brasil' },
  { aId: 25481, bId: 25482 },
  // Os antepassados portugueses: cada pai e mãe da lista forma um casal.
  ...new Map(portuguese.flatMap(([, , , aId, bId]) => (aId && bId ? [[aId, { aId, bId }] as const] : []))).values(),
];

export const evidence: Prisma.EvidenceCreateManyInput[] = [
  { personId: 1, field: 'nascimento', value: '03/09/1713', source: 'Registro de batismo de Paço de Sousa, 5 de setembro de 1713', confidence: 'CONFIRMADO' },
  { personId: 1, field: 'falecimento', value: '06/10/1782', source: 'Texto “O Patriarca da Família Coelho Rodrigues”, no site da ADVC', confidence: 'PROVAVEL', note: 'O texto não cita o documento de origem.' },
  { personId: 1, field: 'falecimento', value: '1783', source: 'Ficha nº 1 do site da ADVC', confidence: 'INCERTO', note: 'As duas datas estão no site da ADVC. Falta o registro de óbito para decidir.' },
  { personId: 1, field: 'casamento', value: 'entre 1743 e 1745', source: 'Estimativa do Grupo de Genealogia Valério Coelho Rodrigues', confidence: 'PROVAVEL', note: 'Ninguém encontrou o registro. Uma testemunha disse conhecer Domiciana já casada desde 1750.' },
  { personId: 2, field: 'nascimento', value: '1728', source: 'Livro de Batismos de Oeiras, 1704–1735, 18 de maio de 1728', confidence: 'CONFIRMADO', note: 'O registro dá a data do batismo, não a do nascimento.' },
  { personId: 2, field: 'pais', value: 'Hilário Vieira de Carvalho e Maria da Encarnação do Rego Monteiro', source: 'Processo de genere de 1793, Arquivo Público do Maranhão', confidence: 'CONFIRMADO', note: 'Achado por Ivonete Paixão em 26 de abril de 2022.' },
  { personId: 2, field: 'pais', value: 'José Vieira de Carvalho e Maria Freire da Silva', source: 'Abimael Ferreira de Carvalho, “Família Coelho Rodrigues – Passado e Presente”, p. 761', confidence: 'INCERTO', note: 'Versão antiga, corrigida pelo processo de 1793. Eles eram os avós.' },
  { personId: 9182, field: 'nascimento', value: 'batizada em 19/07/1759', source: 'Assento copiado no processo de genere de 1793', confidence: 'CONFIRMADO' },
  { personId: 643, field: 'nascimento', value: 'batizado em 03/08/1767', source: 'Texto “O Patriarca da Família Coelho Rodrigues”, no site da ADVC', confidence: 'PROVAVEL' },
];
