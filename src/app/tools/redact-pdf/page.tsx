import ToolShell from '@/components/tool/ToolShell';
import RedactPDFClient from '@/components/tools/RedactPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('redact-pdf');
export { metadata };

export default function RedactPdfPage() {
  return (
    <ToolShell tool={tool}>
      <RedactPDFClient />
    </ToolShell>
  );
}
