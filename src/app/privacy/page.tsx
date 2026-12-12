import { Shield, Lock, Eye, FileText } from 'lucide-react';
import { constructMetadata } from '@/lib/seo';

export const metadata = constructMetadata({
  title: 'Privacy Policy - OmniTool',
  description: 'Learn how OmniTool handles your data and protects your privacy. We are committed to transparency and security.',
  canonical: '/privacy',
});

export default function PrivacyPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-16">
      <div className="text-center mb-16">
        <h1 className="text-4xl font-bold text-[var(--color-text-main)] mb-4">Privacy Policy</h1>
        <p className="text-[var(--color-text-muted)] text-lg">Last updated: December 12, 2026</p>
      </div>

      <div className="prose prose-invert max-w-none space-y-12">
        <section>
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-6 h-6 text-indigo-500" />
            <h2 className="text-2xl font-bold text-[var(--color-text-main)] m-0">Introduction</h2>
          </div>
          <p className="text-[var(--color-text-muted)] leading-relaxed">
            Welcome to OmniTool. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you as to how we look after your personal data when you visit our website and tell you about your privacy rights and how the law protects you.
          </p>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-4">
            <FileText className="w-6 h-6 text-emerald-500" />
            <h2 className="text-2xl font-bold text-[var(--color-text-main)] m-0">Files You Open in Our Tools</h2>
          </div>
          <p className="text-[var(--color-text-muted)] leading-relaxed">
            The PDF and image tools process files inside your web browser, on your own device. The
            files are not uploaded to our servers, and we do not store, read or keep copies of them.
            OCR PDF and Background Remover download their recognition engine or model from a
            third-party content delivery network (jsDelivr and IMG.LY respectively) the first time
            you use them; that is a download to your browser, and your file is not sent. The Page
            Media Extractor is the one exception that uses our server: it sends the web address you
            type, and only that address, so our server can fetch that public page for you.
          </p>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-4">
            <Eye className="w-6 h-6 text-emerald-500" />
            <h2 className="text-2xl font-bold text-[var(--color-text-main)] m-0">Data We Collect</h2>
          </div>
          <p className="text-[var(--color-text-muted)] leading-relaxed mb-4">
            We do not require an account to use most of our tools. However, we may collect the following data:
          </p>
          <ul className="list-disc pl-6 text-[var(--color-text-muted)] space-y-2">
            <li><strong>Usage Data:</strong> Aggregate page-view statistics about how our website is used (via Vercel Web Analytics).</li>
            <li><strong>Ad Interactions:</strong> Data related to advertisements shown on our platform (via Google AdSense).</li>
            <li><strong>Donation Info:</strong> If you donate, we collect your name and email to process the transaction (via Stripe). We do not store credit card details.</li>
          </ul>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-4">
            <Lock className="w-6 h-6 text-purple-500" />
            <h2 className="text-2xl font-bold text-[var(--color-text-main)] m-0">Cookies</h2>
          </div>
          <p className="text-[var(--color-text-muted)] leading-relaxed">
            We use cookies to distinguish you from other users of our website. This helps us to provide you with a good experience when you browse our website and also allows us to improve our site. You can manage your cookie preferences through the consent banner on our site.
          </p>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-4">
            <FileText className="w-6 h-6 text-amber-500" />
            <h2 className="text-2xl font-bold text-[var(--color-text-main)] m-0">Third-Party Services</h2>
          </div>
          <p className="text-[var(--color-text-muted)] leading-relaxed mb-4">
            Our site includes links to third-party services and uses external APIs:
          </p>
          <ul className="list-disc pl-6 text-[var(--color-text-muted)] space-y-2">
            <li><strong>Google AdSense:</strong> To serve advertisements.</li>
            <li><strong>Vercel:</strong> To host the website and provide aggregate traffic statistics.</li>
            <li><strong>Stripe:</strong> To securely process donations.</li>
            <li><strong>jsDelivr and IMG.LY:</strong> To deliver the OCR engine and the background-removal model to your browser. No files are sent to them.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
