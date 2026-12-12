import ToolShell from '@/components/tool/ToolShell';
import SignPDFClient from '@/components/tools/SignPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('sign-pdf');
export { metadata };

export default function SignPdfPage() {
  return (
    <ToolShell tool={tool}>
      <SignPDFClient />
    </ToolShell>
  );
}
