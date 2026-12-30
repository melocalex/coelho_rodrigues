import { randomInt } from 'node:crypto';
import { Body, Controller, Inject, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { submissionSchema, type FamilySubmission, type Submission } from '../../shared/contracts.js';
import { checkFamilyDates } from '../../shared/family-dates.js';
import { tidyName } from '../../shared/text.js';
import { AppError, notFound } from '../common/errors.js';
import { parse } from '../common/parse.js';
import { PrismaService } from '../common/prisma.service.js';
import { NoticeService } from './notice.service.js';

/** Sem 0, O, 1 e I: o protocolo é lido em voz alta e copiado à mão. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const newProtocol = (): string => `CR-${Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')}`;

const DAY_MS = 86_400_000;
/** Bem abaixo do teto do site: um endereço sozinho não fecha os formulários para os outros. */
const ADDRESS_DAY_LIMIT = 60;
/** Bem acima do uso normal da associação. */
const DAY_LIMIT = 2000;
const DAY_PHOTO_LIMIT = 300;

@Controller('v1/submissions')
export class SubmissionsController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(NoticeService) private readonly notice: NoticeService,
  ) {}

  /** Guarda o envio para um voluntário conferir. A árvore não muda aqui. */
  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 }, dia: { limit: ADDRESS_DAY_LIMIT, ttl: DAY_MS } })
  async create(@Body() body: unknown) {
    const input = parse(submissionSchema, body);
    await this.checkRoom(input.kind === 'familia' && input.photo !== null);
    const personId = personOf(input);
    const relative = await this.relative(personId);
    const warnings = input.kind === 'familia' ? dateWarnings(input, relative?.birthYear ?? null) : [];
    const { payload, photo } = split(input);
    const saved = await this.prisma.submission.create({
      data: { protocol: newProtocol(), kind: input.kind, personId, payload, photo, warnings },
      select: { protocol: true },
    });
    this.notice.soon();
    return { protocol: saved.protocol, warnings };
  }

  /** Os limites por endereço seguram um visitante. Este segura um ataque de muitos endereços, antes que ele encha o disco. */
  private async checkRoom(withPhoto: boolean): Promise<void> {
    const createdAt = { gt: new Date(Date.now() - DAY_MS) };
    if ((await this.prisma.submission.count({ where: { createdAt } })) >= DAY_LIMIT)
      throw new AppError(429, 'RATE_LIMITED', 'O site recebeu envios demais hoje. Tente de novo amanhã.');
    if (withPhoto && (await this.prisma.submission.count({ where: { createdAt, photo: { not: null } } })) >= DAY_PHOTO_LIMIT)
      throw new AppError(429, 'RATE_LIMITED', 'O site recebeu fotos demais hoje. Envie sem a foto, ou tente amanhã.');
  }

  private async relative(personId: number | null) {
    if (personId === null) return null;
    const person = await this.prisma.person.findUnique({ where: { id: personId }, select: { birthYear: true, living: true } });
    if (!person) throw notFound('O parente escolhido');
    // O aviso volta para quem envia. Usar o ano de alguém vivo o revelaria.
    return person.living ? { birthYear: null } : person;
  }
}

function personOf(input: Submission): number | null {
  if (input.kind === 'contato') return null;
  return input.kind === 'correcao' ? input.personId : input.relatedPersonId;
}

function dateWarnings(input: FamilySubmission, birthYear: number | null): string[] {
  const issues = checkFamilyDates({
    birth: input.person.birth,
    death: input.person.living ? undefined : input.person.death,
    relative: { birthYear, relation: input.relation },
    children: input.children,
  });
  const error = issues.find((issue) => issue.level === 'erro');
  if (error) throw new AppError(422, 'IMPOSSIBLE_DATES', error.message);
  return issues.map((issue) => issue.message);
}

function split(input: Submission) {
  if (input.kind !== 'familia') return { payload: input, photo: null };
  const { photo, ...rest } = input;
  const payload = {
    ...rest,
    person: { ...rest.person, name: tidyName(rest.person.name) },
    spouseName: tidyName(rest.spouseName),
    children: rest.children.map((child) => ({ ...child, name: tidyName(child.name) })),
  };
  return { payload, photo: photo ? decodeJpeg(photo) : null };
}

function decodeJpeg(dataUrl: string): Uint8Array<ArrayBuffer> {
  const bytes = Uint8Array.from(Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
  // O prefixo da data URL é a palavra de quem envia; os primeiros bytes são a prova.
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff)
    throw new AppError(400, 'VALIDATION_FAILED', 'A foto não é um arquivo JPEG válido.');
  return bytes;
}
