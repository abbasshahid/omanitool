import ToolShell from '@/components/tool/ToolShell';
import ScanToPDFClient from '@/components/tools/ScanToPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('scan-to-pdf');
export { metadata };

export default function ScanToPdfPage() {
  return (
    <ToolShell tool={tool}>
      <ScanToPDFClient />
    </ToolShell>
  );
}
