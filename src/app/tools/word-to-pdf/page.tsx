import ToolShell from '@/components/tool/ToolShell';
import WordToPdfClient from '@/components/tools/WordToPdfClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('word-to-pdf');
export { metadata };

export default function WordToPdfPage() {
  return (
    <ToolShell tool={tool}>
      <WordToPdfClient />
    </ToolShell>
  );
}
