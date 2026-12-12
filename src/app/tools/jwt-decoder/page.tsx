import ToolShell from '@/components/tool/ToolShell';
import JWTDecoderClient from '@/components/tools/JWTDecoderClient';
import { toolPage } from '@/lib/tools/page';

const { tool, metadata } = toolPage('jwt-decoder');
export { metadata };

export default function JwtDecoderPage() {
  return (
    <ToolShell tool={tool}>
      <JWTDecoderClient />
    </ToolShell>
  );
}
