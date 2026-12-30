// The kinds of file shown in the left pane, with the icon and colour of each
import { File, FileImage, FileSpreadsheet, FileText } from 'lucide-react';

export const KINDS = [
  { id: 'images', label: 'Images', Icon: FileImage, color: '#0b7a99', test: /\.(jpe?g|png|gif|webp)$/i },
  { id: 'documents', label: 'Documents', Icon: FileText, color: '#0f6cbd', test: /\.(pdf|docx?|txt|md|pptx?)$/i },
  { id: 'sheets', label: 'Spreadsheets', Icon: FileSpreadsheet, color: '#137333', test: /\.(xlsx?|csv)$/i },
  { id: 'other', label: 'Other', Icon: File, color: '#8a5300', test: /./ },
];

export const kindOf = (name) => KINDS.find((kind) => kind.test.test(name)) || KINDS.at(-1);
