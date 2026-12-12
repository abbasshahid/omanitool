import ToolShell from '@/components/tool/ToolShell';
import PDFMergerClient from '@/components/tools/PDFMergerClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('pdf-merger');
export { metadata };

export default function PdfMergerPage() {
  return (
    <ToolShell tool={tool}>
      <PDFMergerClient />
    </ToolShell>
  );
}
