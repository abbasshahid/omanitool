import ToolShell from '@/components/tool/ToolShell';
import ImageCompressorClient from '@/components/tools/ImageCompressorClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('image-compressor');
export { metadata };

export default function ImageCompressorPage() {
  return (
    <ToolShell tool={tool}>
      <ImageCompressorClient />
    </ToolShell>
  );
}
