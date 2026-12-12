import ToolShell from '@/components/tool/ToolShell';
import AddWatermarkClient from '@/components/tools/AddWatermarkClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('add-watermark');
export { metadata };

export default function AddWatermarkPage() {
  return (
    <ToolShell tool={tool}>
      <AddWatermarkClient />
    </ToolShell>
  );
}
