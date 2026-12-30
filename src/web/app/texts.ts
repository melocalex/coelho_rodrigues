import { useQuery, type QueryClient } from '@tanstack/react-query';
import { DEFAULT_TEXTS, type LightSection, type Texts } from '../../shared/texts';
import { api } from './api';

const query = { queryKey: ['texts'], queryFn: api.texts };
const WAIT_MS = 1500;

/** Busca os textos antes da primeira tela, para ela não trocar de texto na frente de quem lê. Se demorar, segue sem eles. */
export async function loadTexts(client: QueryClient): Promise<void> {
  await Promise.race([client.prefetchQuery({ ...query, retry: false }), new Promise((done) => setTimeout(done, WAIT_MS))]);
}

/** O texto da seção: o editado no painel ou, sem resposta do servidor, o de fábrica. */
export function useTexts<S extends LightSection>(id: S): Pick<Texts, LightSection>[S] {
  const { data } = useQuery(query);
  return (data ?? DEFAULT_TEXTS)[id];
}
