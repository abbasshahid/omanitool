import ToolShell from '@/components/tool/ToolShell';
import CompressPDFClient from '@/components/tools/CompressPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('compress-pdf');
export { metadata };

export default function CompressPdfPage() {
  return (
    <ToolShell tool={tool}>
      <CompressPDFClient />
    </ToolShell>
  );
}
