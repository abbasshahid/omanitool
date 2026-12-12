import ToolShell from '@/components/tool/ToolShell';
import BackgroundRemoverClient from '@/components/tools/BackgroundRemoverClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('background-remover');
export { metadata };

export default function BackgroundRemoverPage() {
  return (
    <ToolShell tool={tool}>
      <BackgroundRemoverClient />
    </ToolShell>
  );
}
