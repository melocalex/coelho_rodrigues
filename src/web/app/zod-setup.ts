import { config } from 'zod';

// Sem isto, o zod testa `eval` ao abrir a página, e a política de segurança do site registra um bloqueio.
// Precisa ser o primeiro import de `main.tsx`: vale para os contratos criados depois.
config({ jitless: true });
