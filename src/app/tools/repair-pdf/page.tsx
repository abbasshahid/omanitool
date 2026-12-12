import ToolShell from '@/components/tool/ToolShell';
import RepairPDFClient from '@/components/tools/RepairPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('repair-pdf');
export { metadata };

export default function RepairPdfPage() {
  return (
    <ToolShell tool={tool}>
      <RepairPDFClient />
    </ToolShell>
  );
}
