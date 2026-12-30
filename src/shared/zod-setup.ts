import { config } from 'zod';

// No navegador, o zod testa `eval` ao criar o primeiro contrato, e a política de segurança do site registra um bloqueio.
// Todo arquivo de `shared` que cria contrato importa este antes. Um import só em `main.tsx` roda tarde: o Vite separa os contratos em outro pacote.
if ('document' in globalThis) config({ jitless: true });
