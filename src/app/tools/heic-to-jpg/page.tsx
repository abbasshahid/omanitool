import ToolShell from '@/components/tool/ToolShell';
import ImageConverterClient from '@/components/tools/ImageConverterClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('heic-to-jpg');
export { metadata };

export default function HeicToJpgPage() {
  return (
    <ToolShell tool={tool}>
      <ImageConverterClient heicOnly />
    </ToolShell>
  );
}
