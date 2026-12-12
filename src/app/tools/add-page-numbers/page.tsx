import ToolShell from '@/components/tool/ToolShell';
import AddPageNumbersClient from '@/components/tools/AddPageNumbersClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('add-page-numbers');
export { metadata };

export default function AddPageNumbersPage() {
  return (
    <ToolShell tool={tool}>
      <AddPageNumbersClient />
    </ToolShell>
  );
}
