const BASE = 'https://www.coelhorodrigues.ong.br/arquivos/';

/** Os arquivos continuam no site da ADVC: alguns citam pessoas vivas, por isso não são copiados para cá. */
export const libraryFiles = [
  {
    title: 'Genealogia de Valério Coelho Rodrigues, versão oficial',
    description: 'Livro do Grupo de Genealogia, de 30/12/2022.',
    fileName: 'Genealogia de Valerio Coelho Rodrigues V2022-12-30.pdf',
    size: 23_560_449,
  },
  {
    title: 'Genealogia de Valério Coelho Rodrigues, versão do site',
    description: 'Dados dos descendentes tirados do site em 03/02/2024.',
    fileName: 'Valerio Coelho Rodrigues - BK - 2024-02-03.pdf',
    size: 15_971_730,
  },
  {
    title: 'Índice remissivo da genealogia',
    description: 'Lista de nomes da versão do site, de 03/02/2024.',
    fileName: 'Indice Remissivo 2024-02-03.pdf',
    size: 2_808_215,
  },
  {
    title: 'Genealogia, versão oficial em Word',
    description: 'O mesmo livro de 30/12/2022, para editar.',
    fileName: 'Genealogia de Valerio Coelho Rodrigues V2022-12-30.docm',
    size: 4_701_726,
  },
  { title: 'Modelo para o livro oficial', description: 'Modelo do Word para escrever textos do livro.', fileName: 'Modelo Genealogia.docm', size: 124_785 },
  { title: 'Formulário de associação', description: 'Planilha da ADVC. Pede também CPF, RG e endereço, que o formulário deste site não recolhe.', fileName: 'Formulario Cadastro.xls', size: 128_512 },
  { title: 'Formulário de dados da família', description: 'Modelo do Word para enviar uma família nova.', fileName: 'Formulario Dados Genealogia.dotx', size: 51_291 },
].map((file) => ({ ...file, url: BASE + encodeURIComponent(file.fileName) }));
