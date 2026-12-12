import ToolShell from '@/components/tool/ToolShell';
import ImageConverterClient from '@/components/tools/ImageConverterClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('image-converter');
export { metadata };

export default function ImageConverterPage() {
  return (
    <ToolShell tool={tool}>
      <ImageConverterClient />
    </ToolShell>
  );
}
