import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ROOT_PERSON_ID, type PedigreeNode } from '../../../shared/contracts';
import { api } from '../../app/api';
import { PersonPicker } from '../../ui/person-picker';
import { Loaded } from '../../ui/states';
import { useTitle } from '../../ui/use-title';
import { Descendants } from './descendants';
import { DescendantsDrawing } from './descendants-drawing';
import { Drawing } from './drawing';
import { Pedigree } from './pedigree';
import type { TreeNode } from './tree-layout';

const ancestors = ({ person, father, mother }: PedigreeNode): TreeNode => ({
  person,
  children: [father, mother].flatMap((parent) => (parent ? [ancestors(parent)] : [])),
});

export function TreePage() {
  const id = Number(useParams().id ?? ROOT_PERSON_ID);
  const navigate = useNavigate();
  const [up, setUp] = useState(false);
  const [list, setList] = useState(false);
  const query = useQuery({ queryKey: ['pedigree', id], queryFn: () => api.pedigree(id) });
  useTitle('Árvore');
  return (
    <div className="page wide">
      <h1>Árvore da família</h1>
      <Loaded query={query}>
        {(tree) => (
          <>
            <div className="tree-controls">
              <PersonPicker label="A partir de" value={tree.person} onChange={(person) => void navigate(person ? `/arvore/${person.id}` : '/buscar')} />
              <fieldset className="segments">
                <legend className="sr-only">Direção da árvore</legend>
                {[false, true].map((option) => (
                  <label key={String(option)}>
                    <input type="radio" name="direcao" checked={up === option} onChange={() => setUp(option)} />
                    <span>{option ? 'Pais e avós' : 'Filhos e netos'}</span>
                  </label>
                ))}
              </fieldset>
              <label className="check">
                <input type="checkbox" checked={list} onChange={(event) => setList(event.target.checked)} />
                <span>Ver como lista</span>
              </label>
            </div>
            {up ? list ? <Pedigree tree={tree} /> : <Drawing key={id} root={ancestors(tree)} up /> : list ? <Descendants key={id} root={tree.person} /> : <DescendantsDrawing key={id} root={tree.person} />}
          </>
        )}
      </Loaded>
    </div>
  );
}
