import ToolShell from '@/components/tool/ToolShell';
import PdfToWordClient from '@/components/tools/PdfToWordClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('pdf-to-word');
export { metadata };

export default function PdfToWordPage() {
  return (
    <ToolShell tool={tool}>
      <PdfToWordClient />
    </ToolShell>
  );
}
