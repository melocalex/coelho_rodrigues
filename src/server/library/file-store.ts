import { randomUUID } from 'node:crypto';
import { createReadStream, type ReadStream } from 'node:fs';
import { mkdir, open, rm, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Injectable } from '@nestjs/common';
import { FILE_MAX_BYTES, FILE_TYPES } from '../../shared/contracts.js';
import { AppError } from '../common/errors.js';

const OLE = [0xd0, 0xcf, 0x11, 0xe0];
const ZIP = [0x50, 0x4b];
/** Primeiros bytes de cada tipo. O nome do arquivo é só a palavra de quem envia. */
const SIGNATURES: Record<string, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  jpg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47],
  doc: OLE,
  xls: OLE,
};

const refuse = (message: string): AppError => new AppError(400, 'VALIDATION_FAILED', message);

export const typeOf = (fileName: string): string => (fileName.split('.').at(-1) ?? '').toLowerCase().replace('jpeg', 'jpg');

/** Guarda os arquivos no disco, com nome sorteado. O nome original nunca vira caminho. */
@Injectable()
export class FileStore {
  private readonly folder = resolve(process.env.FILES_DIR ?? '.data/arquivos');

  async save(fileName: string, body: AsyncIterable<Buffer>): Promise<{ storedAs: string; size: number }> {
    const type = typeOf(fileName);
    if (!FILE_TYPES.some((allowed) => allowed === type)) throw refuse(`Este tipo de arquivo não é aceito. Use: ${FILE_TYPES.join(', ')}.`);
    await mkdir(this.folder, { recursive: true });
    const storedAs = randomUUID();
    const target = await open(join(this.folder, storedAs), 'wx');
    try {
      let size = 0;
      let head = Buffer.alloc(0);
      for await (const chunk of body) {
        size += chunk.length;
        if (size > FILE_MAX_BYTES) throw refuse(`O arquivo passa de ${FILE_MAX_BYTES / 1024 / 1024} MB.`);
        if (head.length < 8) head = Buffer.concat([head, chunk.subarray(0, 8)]);
        await target.writeFile(chunk);
      }
      const signature = SIGNATURES[type] ?? ZIP;
      if (!signature.every((byte, i) => head[i] === byte)) throw refuse('O conteúdo não combina com o tipo do arquivo.');
      await target.close();
      return { storedAs, size };
    } catch (error) {
      await target.close();
      await this.remove(storedAs);
      throw error;
    }
  }

  read(storedAs: string): ReadStream {
    return createReadStream(join(this.folder, storedAs));
  }

  /** `null` quando o arquivo não existe mais. */
  async sizeOf(storedAs: string): Promise<number | null> {
    return stat(join(this.folder, storedAs)).then(({ size }) => size, () => null);
  }

  async remove(storedAs: string): Promise<void> {
    await rm(join(this.folder, storedAs), { force: true });
  }
}
