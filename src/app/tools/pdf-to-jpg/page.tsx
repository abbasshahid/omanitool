import ToolShell from '@/components/tool/ToolShell';
import PDFToJPGClient from '@/components/tools/PDFToJPGClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('pdf-to-jpg');
export { metadata };

export default function PdfToJpgPage() {
  return (
    <ToolShell tool={tool}>
      <PDFToJPGClient />
    </ToolShell>
  );
}
