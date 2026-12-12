import ToolShell from '@/components/tool/ToolShell';
import ImageResizerClient from '@/components/tools/ImageResizerClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('image-resizer');
export { metadata };

export default function ImageResizerPage() {
  return (
    <ToolShell tool={tool}>
      <ImageResizerClient />
    </ToolShell>
  );
}
