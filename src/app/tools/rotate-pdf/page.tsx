import ToolShell from '@/components/tool/ToolShell';
import RotatePDFClient from '@/components/tools/RotatePDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('rotate-pdf');
export { metadata };

export default function RotatePdfPage() {
  return (
    <ToolShell tool={tool}>
      <RotatePDFClient />
    </ToolShell>
  );
}
