import ToolShell from '@/components/tool/ToolShell';
import HTMLToPDFClient from '@/components/tools/HTMLToPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('html-to-pdf');
export { metadata };

export default function HtmlToPdfPage() {
  return (
    <ToolShell tool={tool}>
      <HTMLToPDFClient />
    </ToolShell>
  );
}
