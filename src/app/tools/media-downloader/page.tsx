import ToolShell from '@/components/tool/ToolShell';
import MediaDownloaderClient from '@/components/tools/MediaDownloaderClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('media-downloader');
export { metadata };

export default function MediaDownloaderPage() {
  return (
    <ToolShell tool={tool}>
      <MediaDownloaderClient />
    </ToolShell>
  );
}
