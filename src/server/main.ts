import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import fastifyStatic from '@fastify/static';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';

const webRoot = resolve('dist/web');
const proxies = Number(process.env.TRUST_PROXY ?? 0);

const app = await NestFactory.create<NestFastifyApplication>(
  AppModule,
  new FastifyAdapter({
    // Cabe uma foto de até 2 MB em base64.
    bodyLimit: 3 * 1024 * 1024,
    // Atrás de um proxy, o limite de pedidos precisa do IP do visitante. Sem proxy, o cabeçalho seria forjável.
    // O valor é o número de proxies: só o endereço que o último deles anotou vale.
    trustProxy: proxies > 0 ? (_address, hop) => hop < proxies : false,
  }),
);
const fastify = app.getHttpAdapter().getInstance();

// Envio de arquivo: o corpo chega como fluxo, sem passar inteiro pela memória.
fastify.addContentTypeParser('application/octet-stream', (_request, payload, done) => done(null, payload));

fastify.addHook('onSend', async (request, reply) => {
  // Depois da primeira visita com HTTPS, o navegador nunca mais aceita o site sem ele.
  if (request.protocol === 'https') reply.header('strict-transport-security', 'max-age=31536000');
  reply.header('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  reply.header('x-content-type-options', 'nosniff');
  reply.header('referrer-policy', 'strict-origin-when-cross-origin');
  reply.header(
    'content-security-policy',
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-src https://maps.google.com https://www.google.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
});

if (existsSync(webRoot)) {
  await fastify.register(fastifyStatic, {
    root: webRoot,
    wildcard: false,
    preCompressed: true,
    // O nome em /assets muda quando o conteúdo muda. O resto é conferido a cada visita.
    setHeaders: (reply, path) =>
      void reply.header('cache-control', path.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'),
  });
  // Rota de tela (/pessoa/1) recebe o app; rota de API desconhecida recebe 404 em JSON.
  fastify.get('/*', (request, reply) => {
    if (request.url.startsWith('/v1/') || request.url.startsWith('/assets/'))
      return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Este endereço não existe.' } });
    return reply.sendFile('index.html');
  });
}

app.enableShutdownHooks();
await app.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1');
