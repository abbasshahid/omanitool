import ToolShell from '@/components/tool/ToolShell';
import RemovePagesClient from '@/components/tools/RemovePagesClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('remove-pages');
export { metadata };

export default function RemovePagesPage() {
  return (
    <ToolShell tool={tool}>
      <RemovePagesClient />
    </ToolShell>
  );
}
