import ToolShell from '@/components/tool/ToolShell';
import ExifViewerClient from '@/components/tools/ExifViewerClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('exif-viewer');
export { metadata };

export default function ExifViewerPage() {
  return (
    <ToolShell tool={tool}>
      <ExifViewerClient />
    </ToolShell>
  );
}
