import ToolShell from '@/components/tool/ToolShell';
import EditPDFClient from '@/components/tools/EditPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('edit-pdf');
export { metadata };

export default function EditPdfPage() {
  return (
    <ToolShell tool={tool}>
      <EditPDFClient />
    </ToolShell>
  );
}
