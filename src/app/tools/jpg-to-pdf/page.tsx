import ToolShell from '@/components/tool/ToolShell';
import JPGToPDFClient from '@/components/tools/JPGToPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('jpg-to-pdf');
export { metadata };

export default function JpgToPdfPage() {
  return (
    <ToolShell tool={tool}>
      <JPGToPDFClient />
    </ToolShell>
  );
}
