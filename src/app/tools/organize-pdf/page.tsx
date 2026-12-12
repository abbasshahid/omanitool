import ToolShell from '@/components/tool/ToolShell';
import OrganizePDFClient from '@/components/tools/OrganizePDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('organize-pdf');
export { metadata };

export default function OrganizePdfPage() {
  return (
    <ToolShell tool={tool}>
      <OrganizePDFClient />
    </ToolShell>
  );
}
