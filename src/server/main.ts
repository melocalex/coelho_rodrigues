import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import fastifyStatic from '@fastify/static';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';

const webRoot = resolve('dist/web');

const app = await NestFactory.create<NestFastifyApplication>(
  AppModule,
  new FastifyAdapter({
    // Cabe uma foto de até 2 MB em base64.
    bodyLimit: 3 * 1024 * 1024,
    // Atrás de um proxy, o limite de pedidos precisa do IP do visitante. Sem proxy, o cabeçalho seria forjável.
    trustProxy: process.env.TRUST_PROXY === 'true',
  }),
);
const fastify = app.getHttpAdapter().getInstance();

fastify.addHook('onSend', async (_request, reply) => {
  reply.header('x-content-type-options', 'nosniff');
  reply.header('referrer-policy', 'strict-origin-when-cross-origin');
  reply.header(
    'content-security-policy',
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
});

if (existsSync(webRoot)) {
  await fastify.register(fastifyStatic, { root: webRoot, wildcard: false });
  // Rota de tela (/pessoa/1) recebe o app; rota de API desconhecida recebe 404 em JSON.
  fastify.get('/*', (request, reply) => {
    if (request.url.startsWith('/v1/') || request.url.startsWith('/assets/'))
      return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Este endereço não existe.' } });
    return reply.sendFile('index.html');
  });
}

app.enableShutdownHooks();
await app.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1');
