import ToolShell from '@/components/tool/ToolShell';
import ExtractPagesClient from '@/components/tools/ExtractPagesClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('extract-pages');
export { metadata };

export default function ExtractPagesPage() {
  return (
    <ToolShell tool={tool}>
      <ExtractPagesClient />
    </ToolShell>
  );
}
