import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FILE_MAX_BYTES, FILE_TYPES, type LibraryFile } from '../../../shared/contracts';
import { api, ApiError } from '../../app/api';
import { ExternalLink } from '../../ui/external-link';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { TextField } from '../contribute/fields';
import { fileMeta } from './file-text';

const messageOf = (error: Error): string => (error instanceof ApiError ? error.message : 'Não deu certo. Confira sua internet e tente de novo.');

export function VolunteersPage() {
  useTitle('Área dos voluntários');
  const query = useQuery({ queryKey: ['session'], queryFn: api.session });
  return (
    <div className="page narrow">
      <h1>Área dos voluntários</h1>
      <Loaded query={query}>{({ volunteer }) => (volunteer ? <Manage /> : <Enter />)}</Loaded>
    </div>
  );
}

function Enter() {
  const client = useQueryClient();
  const [key, setKey] = useState('');
  const enter = useMutation({ mutationFn: api.enter, gcTime: 0, onSuccess: () => client.invalidateQueries() });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        enter.mutate(key);
      }}
    >
      <TextField label="Chave dos voluntários" type="password" autoComplete="current-password" value={key} onChange={setKey} error={enter.error ? messageOf(enter.error) : undefined} hint="Quem instalou o site tem a chave." />
      <button type="submit" className="button" disabled={enter.isPending}>
        Entrar
      </button>
    </form>
  );
}

function Manage() {
  const client = useQueryClient();
  const files = useQuery({ queryKey: ['files'], queryFn: api.files });
  const leave = useMutation({ mutationFn: api.leave, onSuccess: () => client.invalidateQueries() });
  return (
    <>
      <Upload />
      <section>
        <h2>Arquivos no site</h2>
        <Loaded query={files}>
          {({ items }) => (
            <ul className="manage">
              {items.map((file) => (
                <Row key={file.id} file={file} />
              ))}
            </ul>
          )}
        </Loaded>
      </section>
      <button type="button" className="button quiet" onClick={() => leave.mutate()}>
        Sair
      </button>
    </>
  );
}

function check(file: File | null, title: string): string {
  if (!file) return 'Escolha um arquivo.';
  const type = file.name.split('.').at(-1)?.toLowerCase().replace('jpeg', 'jpg');
  if (!FILE_TYPES.some((allowed) => allowed === type)) return `Este tipo não é aceito. Use: ${FILE_TYPES.join(', ')}.`;
  if (file.size > FILE_MAX_BYTES) return `O arquivo passa de ${FILE_MAX_BYTES / 1024 / 1024} MB.`;
  return title.trim().length < 3 ? 'Digite o título.' : '';
}

function Upload() {
  const client = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const send = useMutation({
    mutationFn: api.upload,
    onSuccess: () => {
      setFile(null);
      setTitle('');
      setDescription('');
      return client.invalidateQueries({ queryKey: ['files'] });
    },
  });
  const choose = (chosen: File | null) => {
    setFile(chosen);
    setError('');
    if (chosen && !title) setTitle(chosen.name.replace(/\.[^.]+$/, '').replaceAll('_', ' '));
  };
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const problem = check(file, title);
        setError(problem);
        if (!problem && file) send.mutate({ file, title, description });
      }}
    >
      <h2>Enviar arquivo</h2>
      <div className="field">
        <label htmlFor="arquivo">Arquivo</label>
        {/* A troca de chave limpa o campo depois do envio: o navegador não deixa mudar o valor. */}
        <input key={file ? 'com' : 'sem'} hidden={file !== null} id="arquivo" type="file" accept={FILE_TYPES.map((type) => `.${type}`).join(',')} onChange={(event) => choose(event.target.files?.[0] ?? null)} />
        {file && (
          <p className="picked">
            {file.name}
            <button type="button" className="linklike" onClick={() => choose(null)}>
              Trocar
            </button>
          </p>
        )}
      </div>
      <TextField label="Título" value={title} onChange={setTitle} maxLength={160} />
      <TextField label="Descrição (opcional)" value={description} onChange={setDescription} maxLength={400} />
      <p className="hint">O arquivo fica público assim que chega. Confira se ele não traz dados de pessoas vivas.</p>
      {(error || send.error) && (
        <p className="notice error" role="alert">
          {error || (send.error && messageOf(send.error))}
        </p>
      )}
      <div className="stepbar">
        <button type="submit" className="button" disabled={send.isPending}>
          {send.isPending ? 'Enviando…' : 'Enviar e publicar'}
        </button>
      </div>
      <output>{send.isSuccess && !file ? 'Arquivo publicado.' : ''}</output>
    </form>
  );
}

function Row({ file }: { file: LibraryFile }) {
  const client = useQueryClient();
  const [asking, setAsking] = useState(false);
  const onSuccess = () => client.invalidateQueries({ queryKey: ['files'] });
  const publish = useMutation({ mutationFn: api.publishFile, onSuccess });
  const remove = useMutation({ mutationFn: api.removeFile, onSuccess });
  const error = publish.error ?? remove.error;
  return (
    <li>
      <ExternalLink href={file.href}>{file.title}</ExternalLink>
      <small>
        {fileMeta(file)}. {file.published ? 'Público' : 'Oculto'}
      </small>
      <p className="actions">
        <button type="button" className="linklike" onClick={() => publish.mutate({ id: file.id, published: !file.published })}>
          {file.published ? 'Ocultar' : 'Publicar'}
        </button>
        {asking ? (
          <>
            <button type="button" className="linklike danger" onClick={() => remove.mutate(file.id)}>
              Apagar para sempre
            </button>
            <button type="button" className="linklike" onClick={() => setAsking(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" className="linklike" onClick={() => setAsking(true)}>
            Apagar
          </button>
        )}
      </p>
      {error && <p className="field-error">{messageOf(error)}</p>}
    </li>
  );
}
