import ToolShell from '@/components/tool/ToolShell';
import ExcelToPdfClient from '@/components/tools/ExcelToPdfClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('excel-to-pdf');
export { metadata };

export default function ExcelToPdfPage() {
  return (
    <ToolShell tool={tool}>
      <ExcelToPdfClient />
    </ToolShell>
  );
}
