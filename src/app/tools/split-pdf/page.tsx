import ToolShell from '@/components/tool/ToolShell';
import SplitPDFClient from '@/components/tools/SplitPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('split-pdf');
export { metadata };

export default function SplitPdfPage() {
  return (
    <ToolShell tool={tool}>
      <SplitPDFClient />
    </ToolShell>
  );
}
