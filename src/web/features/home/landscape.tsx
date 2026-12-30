const LEAVES = [-80, -58, -36, -14, 14, 36, 58, 80];

function Palm({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-3 0C-2-50-3-95-1-130h4C4-95 4-50 5 0z" fill="#12265c" />
      {LEAVES.map((angle) => (
        <path key={angle} d="M0 0C-13-12-15-34 0-54 15-34 13-12 0 0z" transform={`translate(1 -128) rotate(${angle})`} fill={angle < 0 ? '#1b3a8a' : '#12265c'} />
      ))}
    </g>
  );
}

/** O sertão do Canindé, com carnaúbas, em azul de azulejo. */
export function Landscape() {
  return (
    <svg className="landscape" viewBox="0 0 800 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx="560" cy="152" r="48" fill="#f6c12c" />
      <path d="M0 176c90-34 170-40 262-14s170 6 268-20 190-14 270 18v140H0z" fill="#6f8fd6" />
      <path d="M0 214c120-30 220-10 330-2s250-34 470-8v96H0z" fill="#3f63b8" />
      <path d="M800 236c-150-14-240 4-330 18s-170 6-220 46h550z" fill="#dce6fb" />
      <path d="M0 252c140-20 250 2 330 12 30 10-20 24-60 36H0z" fill="#1b3a8a" />
      <Palm x={96} y={264} size={0.92} />
      <Palm x={188} y={262} size={0.64} />
      <Palm x={690} y={232} size={0.6} />
      <Palm x={744} y={240} size={0.8} />
      <Palm x={420} y={226} size={0.45} />
    </svg>
  );
}
