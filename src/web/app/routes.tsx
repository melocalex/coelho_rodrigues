import { createBrowserRouter } from 'react-router';
import { ContributePage } from '../features/contribute/contribute-page';
import { CorrectionPage } from '../features/contribute/correction-page';
import { FamilyFormPage } from '../features/contribute/family-form-page';
import { MembershipPage } from '../features/contribute/membership-page';
import { HistoryPage } from '../features/history/history-page';
import { HomePage } from '../features/home/home-page';
import { KinshipPage } from '../features/kinship/kinship-page';
import { PersonPage } from '../features/person/person-page';
import { RecordPage } from '../features/records/record-page';
import { RecordsPage } from '../features/records/records-page';
import { SearchPage } from '../features/search/search-page';
import { TreePage } from '../features/tree/tree-page';
import { LostPage, Shell } from './shell';

export const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/buscar', element: <SearchPage /> },
      { path: '/pessoa/:id', element: <PersonPage /> },
      { path: '/arvore/:id?', element: <TreePage /> },
      { path: '/parentesco', element: <KinshipPage /> },
      { path: '/registros', element: <RecordsPage /> },
      { path: '/registros/:id', element: <RecordPage /> },
      { path: '/historia', element: <HistoryPage /> },
      { path: '/participar', element: <ContributePage /> },
      { path: '/participar/familia', element: <FamilyFormPage /> },
      { path: '/participar/corrigir/:id', element: <CorrectionPage /> },
      { path: '/participar/associar', element: <MembershipPage /> },
      { path: '*', element: <LostPage /> },
    ],
  },
]);
