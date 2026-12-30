type Sex = 'M' | 'F';
type Pair = [masculine: string, feminine: string];

const UP: Pair[] = [['pai', 'mãe'], ['avô', 'avó'], ['bisavô', 'bisavó'], ['trisavô', 'trisavó'], ['tetravô', 'tetravó']];
const DOWN: Pair[] = [['filho', 'filha'], ['neto', 'neta'], ['bisneto', 'bisneta'], ['trineto', 'trineta'], ['tetraneto', 'tetraneta']];

const pick = (pair: Pair, sex: Sex): string => pair[sex === 'M' ? 0 : 1];

/** Depois de tetravô e tetraneto, o nome vira número: 5º avô, 6º avô… */
function direct(names: Pair[], distance: number, sex: Sex, numbered: Pair): string {
  const known = names[distance - 1];
  return known ? pick(known, sex) : `${distance - 1}${sex === 'M' ? 'º' : 'ª'} ${pick(numbered, sex)}`;
}

/** tio, tio-avô, tio-bisavô… e sobrinho, sobrinho-neto, sobrinho-bisneto… */
function collateral(base: Pair, names: Pair[], distance: number, sex: Sex): string {
  if (distance === 2) return pick(base, sex);
  const suffix = names[distance - 2];
  return suffix ? `${pick(base, sex)}-${pick(suffix, sex)}` : `${pick(base, sex)}, com ${distance - 1} gerações de diferença,`;
}

/**
 * O que a pessoa A é da pessoa B.
 * `up` e `down` são as gerações de A e de B até o ancestral comum.
 */
export function kinshipName(up: number, down: number, sex: Sex, half: boolean): string {
  if (up === 0) return direct(UP, down, sex, ['avô', 'avó']);
  if (down === 0) return direct(DOWN, up, sex, ['neto', 'neta']);
  if (up === 1 && down === 1) return pick(half ? ['meio-irmão', 'meia-irmã'] : ['irmão', 'irmã'], sex);
  if (up === 1) return collateral(['tio', 'tia'], UP, down, sex);
  if (down === 1) return collateral(['sobrinho', 'sobrinha'], DOWN, up, sex);
  const cousin = `${pick(['primo', 'prima'], sex)} de ${Math.min(up, down) - 1}º grau`;
  const removed = Math.abs(up - down);
  if (removed === 0) return cousin;
  return `${cousin}, com ${removed} ${removed === 1 ? 'geração' : 'gerações'} de diferença,`;
}
