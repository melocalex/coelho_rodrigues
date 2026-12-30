import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { PHOTO_MAX_CHARS } from '../../../shared/contracts';

const MAX_SIDE = 1400;
const START = { light: 0, contrast: 0, gray: false };
type Look = typeof START;

/** Ajusta a foto no próprio aparelho. O arquivo original nunca sai daqui. */
function paint(canvas: HTMLCanvasElement, image: ImageBitmap, look: Look): void {
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (look.light === 0 && look.contrast === 0 && !look.gray) return;
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  const gain = 1 + look.contrast / 100;
  // Uma tabela com os 256 tons evita refazer a conta em cada ponto da foto.
  const tone = Uint8ClampedArray.from({ length: 256 }, (_, v) => (v - 128) * gain + 128 + look.light);
  for (let i = 0; i < data.length; i += 4) {
    const gray = look.gray ? data[i]! * 0.299 + data[i + 1]! * 0.587 + data[i + 2]! * 0.114 : null;
    for (let c = 0; c < 3; c++) data[i + c] = tone[Math.round(gray ?? data[i + c]!)]!;
  }
  context.putImageData(pixels, 0, 0);
}

export function PhotoField({ value, onChange }: { value: string | null; onChange: (photo: string | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<ImageBitmap | null>(null);
  const [look, setLook] = useState<Look>(START);
  const [error, setError] = useState('');

  const deliver = useEffectEvent(onChange);
  useEffect(() => {
    if (!image || !canvas.current) return;
    paint(canvas.current, image, look);
    const photo = canvas.current.toDataURL('image/jpeg', 0.82);
    const fits = photo.length <= PHOTO_MAX_CHARS;
    setError(fits ? '' : 'A foto ficou grande demais. Escolha outra.');
    deliver(fits ? photo : null);
  }, [image, look]);

  const open = async (file: File | undefined) => {
    if (!file) return;
    try {
      setLook(START);
      setImage(await createImageBitmap(file));
    } catch {
      setError('Não consegui abrir este arquivo. Use uma foto JPG ou PNG.');
    }
  };
  const remove = () => {
    setImage(null);
    onChange(null);
  };

  return (
    <div className="field photo">
      <label htmlFor="foto">Foto da pessoa ou do documento (opcional)</label>
      {image ? (
        <>
          <canvas ref={canvas}>Prévia da foto ajustada</canvas>
          <Slider label="Luz" value={look.light} onChange={(light) => setLook({ ...look, light })} />
          <Slider label="Contraste" value={look.contrast} onChange={(contrast) => setLook({ ...look, contrast })} />
          <label className="check">
            <input type="checkbox" checked={look.gray} onChange={(event) => setLook({ ...look, gray: event.target.checked })} />
            <span>Preto e branco, bom para documento amarelado</span>
          </label>
          <p className="actions">
            <button type="button" className="linklike" onClick={() => setLook(START)}>
              Desfazer ajustes
            </button>
            <button type="button" className="linklike" onClick={remove}>
              Tirar a foto
            </button>
          </p>
        </>
      ) : value ? (
        <>
          <img src={value} alt="Foto escolhida" />
          <button type="button" className="linklike" onClick={remove}>
            Tirar a foto
          </button>
        </>
      ) : (
        <input id="foto" type="file" accept="image/*" onChange={(event) => void open(event.target.files?.[0])} />
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input type="range" min={-60} max={60} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
