import ToolShell from '@/components/tool/ToolShell';
import CropPDFClient from '@/components/tools/CropPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('crop-pdf');
export { metadata };

export default function CropPdfPage() {
  return (
    <ToolShell tool={tool}>
      <CropPDFClient />
    </ToolShell>
  );
}
