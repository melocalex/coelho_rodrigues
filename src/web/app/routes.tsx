import { createBrowserRouter, redirect } from 'react-router';
import { HomePage } from '../features/home/home-page';
import { PersonPage } from '../features/person/person-page';
import { SearchPage } from '../features/search/search-page';
import { LostPage, Shell } from './shell';

/** Capa, busca e pessoa vêm no primeiro pacote. As outras telas são baixadas quando abrem. */
export const router = createBrowserRouter([
  {
    element: <Shell />,
    hydrateFallbackElement: <p className="page">Abrindo…</p>,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/buscar', element: <SearchPage /> },
      { path: '/pessoa/:id', element: <PersonPage /> },
      { path: '/arvore/:id?', lazy: async () => ({ Component: (await import('../features/tree/tree-page')).TreePage }) },
      { path: '/parentesco', lazy: async () => ({ Component: (await import('../features/kinship/kinship-page')).KinshipPage }) },
      { path: '/registros', lazy: async () => ({ Component: (await import('../features/records/records-page')).RecordsPage }) },
      { path: '/registros/:id', lazy: async () => ({ Component: (await import('../features/records/record-page')).RecordPage }) },
      { path: '/historia', lazy: async () => ({ Component: (await import('../features/history/history-page')).HistoryPage }) },
      { path: '/livro', lazy: async () => ({ Component: (await import('../features/book/book-page')).BookPage }) },
      { path: '/livro/:number', lazy: async () => ({ Component: (await import('../features/book/chapter-page')).ChapterPage }) },
      { path: '/aniversarios', lazy: async () => ({ Component: (await import('../features/person/anniversaries-page')).AnniversariesPage }) },
      { path: '/locais', lazy: async () => ({ Component: (await import('../features/places/places-page')).PlacesPage }) },
      { path: '/arquivos', lazy: async () => ({ Component: (await import('../features/library/files-page')).FilesPage }) },
      { path: '/voluntarios', loader: () => redirect('/admin') },
      {
        path: '/admin',
        lazy: async () => ({ Component: (await import('../features/admin/admin-page')).AdminPage }),
        children: [
          { index: true, lazy: async () => ({ Component: (await import('../features/admin/inbox-panel')).InboxPanel }) },
          { path: 'envios/:id', lazy: async () => ({ Component: (await import('../features/admin/submission-panel')).SubmissionPanel }) },
          { path: 'historico', lazy: async () => ({ Component: (await import('../features/admin/activity-panel')).ActivityPanel }) },
          { path: 'auditoria', lazy: async () => ({ Component: (await import('../features/admin/audit-panel')).AuditPanel }) },
          { path: 'arquivos', lazy: async () => ({ Component: (await import('../features/admin/files-panel')).FilesPanel }) },
          { path: 'textos', lazy: async () => ({ Component: (await import('../features/admin/texts-panel')).TextsPanel }) },
          { path: 'textos/:section', lazy: async () => ({ Component: (await import('../features/admin/text-editor')).TextEditorPanel }) },
        ],
      },
      { path: '/associacao', lazy: async () => ({ Component: (await import('../features/association/association-page')).AssociationPage }) },
      { path: '/mais', lazy: async () => ({ Component: (await import('../features/help/more-page')).MorePage }) },
      { path: '/ajuda', lazy: async () => ({ Component: (await import('../features/help/help-page')).HelpPage }) },
      { path: '/contato', lazy: async () => ({ Component: (await import('../features/contribute/contact-page')).ContactPage }) },
      { path: '/participar', lazy: async () => ({ Component: (await import('../features/contribute/contribute-page')).ContributePage }) },
      { path: '/participar/familia', lazy: async () => ({ Component: (await import('../features/contribute/family-form-page')).FamilyFormPage }) },
      { path: '/participar/corrigir/:id', lazy: async () => ({ Component: (await import('../features/contribute/correction-page')).CorrectionPage }) },
      { path: '/participar/associar', lazy: async () => ({ Component: (await import('../features/contribute/membership-page')).MembershipPage }) },
      { path: '*', element: <LostPage /> },
    ],
  },
]);
