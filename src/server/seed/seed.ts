import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { normalize } from '../../shared/text.js';
import { PrismaService } from '../common/prisma.service.js';
import { evidence, historicPeople, unions } from './history.js';
import { libraryFiles } from './library.js';
import { records } from './records.js';
import { samplePeople, sampleUnions } from './sample.js';

if (existsSync('.env')) loadEnvFile('.env');

const prisma = new PrismaService();
const reset = process.argv.includes('--recomecar');

// Banco com gente dentro fica como está. Apagar exige pedido claro e banco local.
if ((await prisma.person.count()) > 0) {
  if (!reset) {
    console.log('O banco já tem pessoas. Nada foi mudado. Para apagar e recomeçar: pnpm db:reset');
    process.exit(0);
  }
  const host = new URL(process.env.DATABASE_URL ?? 'postgresql://ausente').hostname;
  if (!['127.0.0.1', 'localhost'].includes(host)) throw new Error('--recomecar só roda em banco local.');
}

const people = [...historicPeople, ...samplePeople].map((person) => ({
  ...person,
  searchName: normalize(`${person.name} ${person.nickname ?? ''}`),
  searchPlace: normalize([person.birthPlace, person.deathPlace].filter(Boolean).join(' | ')),
  searchOccupation: normalize(person.occupation ?? ''),
  searchNotes: normalize(person.notes ?? ''),
}));

await prisma.$transaction([
  prisma.recordPerson.deleteMany(),
  prisma.record.deleteMany(),
  prisma.evidence.deleteMany(),
  prisma.union.deleteMany(),
  prisma.submission.deleteMany(),
  prisma.person.deleteMany(),
  // Os arquivos enviados por voluntários ficam; só os links da lista inicial são refeitos.
  prisma.libraryFile.deleteMany({ where: { storedAs: null } }),
  prisma.libraryFile.createMany({ data: libraryFiles }),
  // Um só INSERT: o Postgres confere pai e mãe no fim do comando, então a ordem não importa.
  prisma.person.createMany({ data: people }),
  prisma.union.createMany({ data: [...unions, ...sampleUnions] }),
  prisma.evidence.createMany({ data: evidence }),
  prisma.record.createMany({
    data: records.map(({ people: _people, ...record }) => ({
      ...record,
      searchText: normalize(`${record.title} ${record.place} ${record.summary} ${record.transcription}`),
    })),
  }),
  prisma.recordPerson.createMany({
    data: records.flatMap((record) => record.people.map(([personId, role]) => ({ recordId: record.id, personId, role }))),
  }),
]);
await prisma.$disconnect();
console.log(`Acervo de demonstração gravado: ${people.length} pessoas e ${records.length} registros.`);
