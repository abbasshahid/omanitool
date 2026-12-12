import ToolShell from '@/components/tool/ToolShell';
import ComparePDFClient from '@/components/tools/ComparePDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('compare-pdf');
export { metadata };

export default function ComparePdfPage() {
  return (
    <ToolShell tool={tool}>
      <ComparePDFClient />
    </ToolShell>
  );
}
