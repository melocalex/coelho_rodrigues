import { useState } from 'react';
import { Picture } from '../../ui/picture';

/** As bandeiras do topo. A imagem do site antigo continua a um toque. */
export function Flags() {
  const [original, setOriginal] = useState(false);
  return (
    <div className="flags">
      {original ? <img className="picture" src="/imagens/bandeiras-original.jpg" alt="Bandeiras do Brasil e de Portugal, na imagem do site antigo." /> : <Picture name="bandeiras" alt="Bandeiras do Brasil e de Portugal no mesmo pano, em gravura." eager />}
      <button type="button" onClick={() => setOriginal(!original)}>
        {original ? 'Ver imagem nova' : 'Ver original'}
      </button>
    </div>
  );
}
