import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../common/prisma.service.js';
import { FileStore } from '../library/file-store.js';
import { geocode } from '../places/geocode.js';
import { PlacesService } from '../places/places.service.js';

const EXAMPLES = 20;
const OLDEST = 110;
const of = (row: Record<string, number> | undefined, key: string): number => row?.[key] ?? 0;

/** Cada consulta devolve as pessoas com o problema. A pergunta usa os nomes de `Person` como `p`. */
const PEOPLE_CHECKS: { label: string; help: string; from: Prisma.Sql }[] = [
  {
    label: 'Faleceu antes de nascer',
    help: 'Uma das datas está trocada.',
    from: Prisma.sql`"Person" p WHERE p."deathYear" < p."birthYear" OR p."deathDate" < p."birthDate"`,
  },
  {
    label: `Viveu mais de ${OLDEST} anos`,
    help: 'Confira o ano de nascimento e o de falecimento.',
    from: Prisma.sql`"Person" p WHERE p."deathYear" - p."birthYear" > ${OLDEST}`,
  },
  {
    label: 'O ano não combina com a data',
    help: 'O site guarda o ano e a data completa. Os dois precisam dizer o mesmo.',
    from: Prisma.sql`"Person" p WHERE left(p."birthDate", 4) <> p."birthYear"::text OR left(p."deathDate", 4) <> p."deathYear"::text`,
  },
  {
    label: 'Marcada como viva, mas já faleceu',
    help: 'Tem falecimento anotado, ou nasceu há mais de 110 anos. Enquanto isso, o site esconde os dados dela.',
    from: Prisma.sql`"Person" p WHERE p.living AND (p."deathYear" IS NOT NULL OR p."deathPlace" IS NOT NULL OR p."birthYear" < extract(year FROM now()) - ${OLDEST})`,
  },
  {
    label: 'Idade impossível para ser pai ou mãe',
    help: 'O pai ou a mãe teria menos de 13 ou mais de 80 anos no nascimento.',
    from: Prisma.sql`"Person" p JOIN "Person" parent ON parent.id IN (p."fatherId", p."motherId") WHERE p."birthYear" - parent."birthYear" NOT BETWEEN 13 AND 80`,
  },
  {
    label: 'Nasceu depois da morte da mãe',
    help: 'Confira se a mãe é mesmo esta.',
    from: Prisma.sql`"Person" p JOIN "Person" mother ON mother.id = p."motherId" WHERE p."birthYear" > mother."deathYear"`,
  },
  {
    label: 'Pai e mãe trocados',
    help: 'O pai está com sexo feminino, ou a mãe com masculino.',
    from: Prisma.sql`"Person" p WHERE EXISTS (SELECT 1 FROM "Person" f WHERE f.id = p."fatherId" AND f.sex = 'F') OR EXISTS (SELECT 1 FROM "Person" m WHERE m.id = p."motherId" AND m.sex = 'M')`,
  },
  {
    label: 'Pais sem casamento anotado',
    help: 'Têm filhos juntos, mas o acervo não os liga como casal. Aparece aqui o filho.',
    from: Prisma.sql`"Person" p WHERE p."fatherId" IS NOT NULL AND p."motherId" IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM "Union" u WHERE u."aId" = p."fatherId" AND u."bId" = p."motherId")
      AND NOT EXISTS (SELECT 1 FROM "Union" u WHERE u."aId" = p."motherId" AND u."bId" = p."fatherId")`,
  },
  {
    label: 'Pode ser a mesma pessoa duas vezes',
    help: 'Mesmo nome e mesmo ano de nascimento.',
    from: Prisma.sql`"Person" p JOIN (SELECT "searchName", "birthYear" FROM "Person" WHERE "birthYear" IS NOT NULL GROUP BY 1, 2 HAVING count(*) > 1) twin USING ("searchName", "birthYear")`,
  },
  {
    label: 'Sem nenhum parente',
    help: 'Não tem pai, mãe, cônjuge nem filhos no acervo.',
    from: Prisma.sql`"Person" p WHERE p."fatherId" IS NULL AND p."motherId" IS NULL
      AND NOT EXISTS (SELECT 1 FROM "Union" u WHERE u."aId" = p.id) AND NOT EXISTS (SELECT 1 FROM "Union" u WHERE u."bId" = p.id)
      AND NOT EXISTS (SELECT 1 FROM "Person" c WHERE c."fatherId" = p.id) AND NOT EXISTS (SELECT 1 FROM "Person" c WHERE c."motherId" = p.id)`,
  },
];

/** Só lê. Mostra nome e número, que o site já mostra; nunca a data de quem está vivo. */
@Injectable()
export class AuditService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PlacesService) private readonly places: PlacesService,
    @Inject(FileStore) private readonly store: FileStore,
  ) {}

  async report() {
    const [types, people, places, files, orphans] = await Promise.all([this.types(), this.people(), this.unplaced(), this.brokenFiles(), this.orphans()]);
    return { types, checks: [...people, places, files, orphans] };
  }

  /** Quanto de cada campo está preenchido, por tipo de dado. */
  private async types() {
    const [[person], [union], [record], evidence, old] = await Promise.all([
      this.prisma.$queryRaw<Record<string, number>[]>`
        SELECT count(*)::int AS total, count("birthYear")::int AS nascimento, count("birthPlace")::int AS "ondeNasceu",
          (count(*) FILTER (WHERE NOT living))::int AS falecidas, count("deathYear")::int AS falecimento, count("deathPlace")::int AS "ondeFaleceu",
          (count(*) FILTER (WHERE "fatherId" IS NOT NULL AND "motherId" IS NOT NULL))::int AS pais, count(occupation)::int AS profissao, count("familySearchId")::int AS familysearch
        FROM "Person"`,
      this.prisma.$queryRaw<Record<string, number>[]>`SELECT count(*)::int AS total, count(label)::int AS data, count(place)::int AS lugar FROM "Union"`,
      this.prisma.$queryRaw<Record<string, number>[]>`
        SELECT count(*)::int AS total, (count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "RecordPerson" l WHERE l."recordId" = r.id)))::int AS ligados FROM "Record" r`,
      this.prisma.evidence.groupBy({ by: ['personId'] }),
      this.prisma.oldSiteAnniversary.count(),
    ]);
    const total = of(person, 'total');
    const dead = of(person, 'falecidas');
    return [
      {
        name: 'Pessoas', total,
        fields: [
          { label: 'Data de nascimento', filled: of(person, 'nascimento'), of: total },
          { label: 'Onde nasceu', filled: of(person, 'ondeNasceu'), of: total },
          { label: 'Data de falecimento', filled: of(person, 'falecimento'), of: dead },
          { label: 'Onde faleceu', filled: of(person, 'ondeFaleceu'), of: dead },
          { label: 'Pai e mãe', filled: of(person, 'pais'), of: total },
          { label: 'Profissão', filled: of(person, 'profissao'), of: total },
          { label: 'Código no FamilySearch', filled: of(person, 'familysearch'), of: total },
          { label: 'Alguma fonte', filled: evidence.length, of: total },
        ],
      },
      {
        name: 'Casamentos', total: of(union, 'total'),
        fields: [{ label: 'Data', filled: of(union, 'data'), of: of(union, 'total') }, { label: 'Lugar', filled: of(union, 'lugar'), of: of(union, 'total') }],
      },
      { name: 'Registros antigos', total: of(record, 'total'), fields: [{ label: 'Ligados a uma pessoa', filled: of(record, 'ligados'), of: of(record, 'total') }] },
      { name: 'Aniversários do site antigo', total: old, fields: [] },
    ];
  }

  private people() {
    return Promise.all(
      PEOPLE_CHECKS.map(async ({ label, help, from }) => {
        const rows = await this.prisma.$queryRaw<{ id: number; name: string; total: number }[]>`
          SELECT id, name, count(*) OVER ()::int AS total FROM (SELECT DISTINCT p.id, p.name FROM ${from}) found ORDER BY id LIMIT ${EXAMPLES}`;
        return { label, help, count: rows[0]?.total ?? 0, examples: rows.map(({ id, name }) => ({ name, path: `/pessoa/${id}` })) };
      }),
    );
  }

  private async unplaced() {
    const lost = (await this.places.list()).filter((place) => !geocode(place.name));
    return {
      label: 'Lugar sem ponto no mapa',
      help: 'Escreva o município e o estado: “Fazenda X, Paulistana, Piauí, Brasil”.',
      count: lost.length,
      examples: lost.slice(0, EXAMPLES).map(({ name }) => ({ name, path: `/buscar?campo=lugar&q=${encodeURIComponent(name)}` })),
    };
  }

  private async brokenFiles() {
    const files = await this.prisma.libraryFile.findMany({ where: { storedAs: { not: null } }, select: { title: true, size: true, storedAs: true }, take: 1000 });
    const sizes = await Promise.all(files.map((file) => this.store.sizeOf(file.storedAs ?? '')));
    const broken = files.filter((file, i) => sizes[i] !== file.size);
    return {
      label: 'Arquivo perdido ou cortado',
      help: 'O arquivo guardado não existe mais ou não tem o tamanho certo. Envie de novo.',
      count: broken.length,
      examples: broken.slice(0, EXAMPLES).map(({ title }) => ({ name: title, path: '/admin/arquivos' })),
    };
  }

  private async orphans() {
    const rows = await this.prisma.$queryRaw<{ id: string; protocol: string; total: number }[]>`
      SELECT id, protocol, count(*) OVER ()::int AS total FROM "Submission" s
      WHERE "personId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Person" p WHERE p.id = s."personId") ORDER BY "createdAt" LIMIT ${EXAMPLES}`;
    return {
      label: 'Envio sobre quem saiu do acervo',
      help: 'A pessoa citada não existe mais. Procure a página nova dela antes de responder.',
      count: rows[0]?.total ?? 0,
      examples: rows.map(({ id, protocol }) => ({ name: protocol, path: `/admin/envios/${id}` })),
    };
  }
}
