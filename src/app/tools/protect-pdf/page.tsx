import ToolShell from '@/components/tool/ToolShell';
import ProtectPDFClient from '@/components/tools/ProtectPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('protect-pdf');
export { metadata };

export default function ProtectPdfPage() {
  return (
    <ToolShell tool={tool}>
      <ProtectPDFClient />
    </ToolShell>
  );
}
