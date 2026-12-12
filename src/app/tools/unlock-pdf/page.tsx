import ToolShell from '@/components/tool/ToolShell';
import UnlockPDFClient from '@/components/tools/UnlockPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('unlock-pdf');
export { metadata };

export default function UnlockPdfPage() {
  return (
    <ToolShell tool={tool}>
      <UnlockPDFClient />
    </ToolShell>
  );
}
