import type { PartialDate } from './contracts.js';

export interface DateIssue {
  level: 'erro' | 'aviso';
  message: string;
}

export interface FamilyDates {
  birth?: PartialDate | undefined;
  death?: PartialDate | undefined;
  /** Ano de nascimento do parente já cadastrado e o papel da pessoa nova em relação a ele. */
  relative?: { birthYear: number | null; relation: 'filho' | 'conjuge' | 'pai' | 'mae' | 'irmao' } | undefined;
  children?: { name: string; birth: PartialDate }[] | undefined;
}

const PARENT_MIN_AGE = 13;
const MOTHER_MAX_AGE = 55;
const FATHER_MAX_AGE = 80;
const MAX_AGE = 110;

export function yearOf(date: PartialDate | undefined): number | null {
  if (!date || date.precision === 'desconhecida') return null;
  return Number(date.precision === 'exata' ? date.value.slice(0, 4) : date.value);
}

/** Distância entre pai ou mãe e filho. Datas aproximadas só geram aviso. */
function checkGap(parentYear: number, childYear: number, child: string, maxAge: number): DateIssue[] {
  const gap = childYear - parentYear;
  if (gap <= 0) return [{ level: 'erro', message: `${child} aparece como mais velho que o próprio pai ou mãe.` }];
  if (gap < PARENT_MIN_AGE)
    return [{ level: 'aviso', message: `Pai ou mãe teria só ${gap} anos no nascimento de ${child}.` }];
  if (gap > maxAge) return [{ level: 'aviso', message: `Pai ou mãe teria ${gap} anos no nascimento de ${child}.` }];
  return [];
}

function checkLifespan(input: FamilyDates, thisYear: number): DateIssue[] {
  const born = yearOf(input.birth);
  const died = yearOf(input.death);
  const issues: DateIssue[] = [];
  if ([born, died].some((year) => year !== null && year > thisYear))
    issues.push({ level: 'erro', message: 'Há uma data no futuro. Confira o ano.' });
  if (born === null || died === null) return issues;
  const exact = input.birth?.precision === 'exata' && input.death?.precision === 'exata';
  if (died < born || (exact && input.death!.value < input.birth!.value))
    issues.push({ level: 'erro', message: 'A data de falecimento vem antes do nascimento.' });
  else if (died - born > MAX_AGE)
    issues.push({ level: 'aviso', message: `A pessoa teria vivido ${died - born} anos.` });
  return issues;
}

function checkRelative(input: FamilyDates): DateIssue[] {
  const born = yearOf(input.birth);
  const other = input.relative?.birthYear ?? null;
  if (!input.relative || born === null || other === null) return [];
  const { relation } = input.relative;
  if (relation === 'filho') return checkGap(other, born, 'a pessoa nova', FATHER_MAX_AGE);
  if (relation === 'pai') return checkGap(born, other, 'seu parente', FATHER_MAX_AGE);
  if (relation === 'mae') return checkGap(born, other, 'seu parente', MOTHER_MAX_AGE);
  const gap = Math.abs(born - other);
  const [who, limit] = relation === 'irmao' ? ['Os irmãos teriam', 40] : ['O casal teria', 50];
  return gap > limit ? [{ level: 'aviso', message: `${who} ${gap} anos de diferença.` }] : [];
}

/** Confere se as datas de uma família fazem sentido juntas. Erro impede o envio; aviso só pede atenção. */
export function checkFamilyDates(input: FamilyDates, thisYear = new Date().getFullYear()): DateIssue[] {
  const born = yearOf(input.birth);
  const children = (input.children ?? []).flatMap((child) => {
    const year = yearOf(child.birth);
    if (year !== null && year > thisYear)
      return [{ level: 'erro' as const, message: `${child.name || 'Um filho'} tem uma data no futuro.` }];
    return year === null || born === null ? [] : checkGap(born, year, child.name || 'um filho', FATHER_MAX_AGE);
  });
  return [...checkLifespan(input, thisYear), ...checkRelative(input), ...children];
}
