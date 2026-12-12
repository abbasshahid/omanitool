import ToolShell from '@/components/tool/ToolShell';
import OCRPDFClient from '@/components/tools/OCRPDFClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('ocr-pdf');
export { metadata };

export default function OcrPdfPage() {
  return (
    <ToolShell tool={tool}>
      <OCRPDFClient />
    </ToolShell>
  );
}
