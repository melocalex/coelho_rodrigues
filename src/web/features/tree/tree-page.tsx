import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ROOT_PERSON_ID } from '../../../shared/contracts';
import { api } from '../../app/api';
import { PersonPicker } from '../../ui/person-picker';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { Descendants } from './descendants';
import { Pedigree } from './pedigree';

export function TreePage() {
  const id = Number(useParams().id ?? ROOT_PERSON_ID);
  const navigate = useNavigate();
  const [view, setView] = useState<'descendentes' | 'ancestrais'>('descendentes');
  const query = useQuery({ queryKey: ['pedigree', id], queryFn: () => api.pedigree(id) });
  useTitle('Árvore');
  return (
    <div className="page">
      <h1>Árvore da família</h1>
      <Loaded query={query}>
        {(tree) => (
          <>
            <PersonPicker label="A partir de" value={tree.person} onChange={(person) => (person ? void navigate(`/arvore/${person.id}`) : void navigate('/buscar'))} />
            <fieldset className="segments">
              <legend className="sr-only">Direção da árvore</legend>
              {(['descendentes', 'ancestrais'] as const).map((option) => (
                <label key={option}>
                  <input type="radio" name="direcao" checked={view === option} onChange={() => setView(option)} />
                  <span>{option === 'descendentes' ? 'Filhos e netos' : 'Pais e avós'}</span>
                </label>
              ))}
            </fieldset>
            {view === 'descendentes' ? <Descendants key={id} root={tree.person} /> : <Pedigree tree={tree} />}
          </>
        )}
      </Loaded>
    </div>
  );
}
