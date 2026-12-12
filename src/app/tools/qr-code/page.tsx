import ToolShell from '@/components/tool/ToolShell';
import QRCodeClient from '@/components/tools/QRCodeClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('qr-code');
export { metadata };

export default function QrCodePage() {
  return (
    <ToolShell tool={tool}>
      <QRCodeClient />
    </ToolShell>
  );
}
