import ToolShell from '@/components/tool/ToolShell';
import PdfToExcelClient from '@/components/tools/PdfToExcelClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('pdf-to-excel');
export { metadata };

export default function PdfToExcelPage() {
  return (
    <ToolShell tool={tool}>
      <PdfToExcelClient />
    </ToolShell>
  );
}
