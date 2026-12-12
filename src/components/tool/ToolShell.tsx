import Link from 'next/link';
import { Check, ChevronRight, ShieldCheck } from 'lucide-react';
import { getCategory, getRelatedTools, toolPath, type Tool } from '@/lib/tools/registry';
import { generateBreadcrumbSchema, generateFaqSchema, generateSoftwareSchema } from '@/lib/seo';
import { getToolContent, type ToolFaq } from '@/lib/tools/content';
import UplinkMeter from '@/components/layout/UplinkMeter';
import AdSlot from '@/components/ads/AdSlot';

export type { ToolFaq };

interface ToolShellProps {
  tool: Tool;
  /** The interactive part of the page. */
  children: React.ReactNode;
  /** Ordered steps. Defaults to the tool's entry in `content.ts`. */
  steps?: string[];
  /** Defaults to the tool's entry in `content.ts`. */
  faq?: ToolFaq[];
  /** Overrides the default note about where processing happens. */
  privacyNote?: string;
}

export default function ToolShell({ tool, children, steps: stepsProp, faq: faqProp, privacyNote }: ToolShellProps) {
  const content = getToolContent(tool.id);
  const steps = stepsProp ?? content?.steps;
  const faq = faqProp ?? content?.faq;
  const category = getCategory(tool.category);
  const categoryPath = `/tools/category/${category.id}`;
  // Only claim what holds for this tool: tools that fetch a model or engine
  // from a CDN do not work offline on first use.
  const checks = [
    'No upload',
    'No account',
    'Free, no usage quota',
    ...(tool.remoteAssets ? [] : ['Works offline once loaded']),
  ];
  const related = getRelatedTools(tool);
  const Icon = tool.icon;

  return (
    <div className="shell py-6 md:py-9">
      {/* Structured data is generated from what the page actually shows. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateSoftwareSchema({ ...tool, path: toolPath(tool) })),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            generateBreadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: `${category.label} tools`, path: categoryPath },
              { name: tool.name, path: toolPath(tool) },
            ]),
          ),
        }}
      />
      {faq && faq.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(generateFaqSchema(faq)) }}
        />
      )}

      {/* ------------------------------------------------------- breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1 font-mono text-xs text-[var(--text-subtle)]">
          <li>
            <Link href="/" className="transition-colors hover:text-[var(--text)]">
              Home
            </Link>
          </li>
          <ChevronRight className="size-3" aria-hidden />
          <li>
            <Link href={categoryPath} className="transition-colors hover:text-[var(--text)]">
              {category.label} tools
            </Link>
          </li>
          <ChevronRight className="size-3" aria-hidden />
          <li aria-current="page" className="text-[var(--text)]">
            {tool.name}
          </li>
        </ol>
      </nav>

      {/* ------------------------------------------------------------ header */}
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] text-[var(--signal)] shadow-[var(--shadow-card)]">
            <Icon className="size-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{tool.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-[var(--text-muted)]">{tool.description}</p>
          </div>
        </div>
        <div className="shrink-0 md:pt-2">
          <UplinkMeter />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <section className="panel p-4 shadow-[var(--shadow-card)] sm:p-5">{children}</section>

          {/* ------------------------------------------------------ how it works */}
          {steps && steps.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-bold">How to use {tool.name}</h2>
              {/* Numbered because these are sequential: step two needs step one done. */}
              <ol className="mt-4 flex flex-col gap-3">
                {steps.map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                      {index + 1}
                    </span>
                    <span className="text-sm text-[var(--text-muted)]">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* --------------------------------------------------------------- faq */}
          {faq && faq.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-bold">{tool.name}: common questions</h2>
              <div className="mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)]">
                {faq.map((entry) => (
                  <details key={entry.question} className="group py-3">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-[var(--text)] marker:content-['']">
                      {entry.question}
                      <ChevronRight className="size-4 shrink-0 text-[var(--text-subtle)] transition-transform group-open:rotate-90" />
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{entry.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
          <AdSlot placement="footer" className="mt-10" />
        </div>

        {/* ---------------------------------------------------------- sidebar */}
        <aside className="flex flex-col gap-6">
          <div className="rounded-[var(--radius-lg)] border border-[var(--live)]/30 bg-[var(--surface)] p-4">
            <p className="flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="size-4 text-[var(--live)]" />
              {tool.usesNetwork ? 'What gets sent' : 'This file is not uploaded'}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              {privacyNote ??
                (tool.usesNetwork
                  ? 'This tool asks our server to fetch a public page for you, because browsers block cross-site requests. Only the address you type is sent — nothing from your device.'
                  : 'Your browser opens the file from your own disk and does the work there. Nothing is transmitted, so there is no copy of your document for us to store, read, hand over or lose.')}
            </p>
            {tool.remoteAssets && (
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-subtle)]">
                On first use your browser downloads {tool.remoteAssets}. That is a download only — your file is not sent.
              </p>
            )}
            {!tool.usesNetwork && (
              <ul className="mt-3 flex flex-col gap-1.5 border-t border-[var(--border)] pt-3">
                {checks.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <Check className="size-3.5 shrink-0 text-[var(--live)]" />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {related.length > 0 && (
            <div>
              <h2 className="eyebrow mb-3">Related tools</h2>
              <ul className="flex flex-col gap-1">
                {related.map((item) => {
                  const RelatedIcon = item.icon;
                  return (
                    <li key={item.id}>
                      <Link
                        href={toolPath(item)}
                        className="group flex items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-2 transition-colors hover:bg-[var(--surface-2)]"
                      >
                        <RelatedIcon className="size-4 shrink-0 text-[var(--text-subtle)] transition-colors group-hover:text-[var(--signal)]" />
                        <span className="text-sm text-[var(--text-muted)] transition-colors group-hover:text-[var(--text)]">
                          {item.name}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <AdSlot placement="sidebar" desktopOnly className="sticky top-20" />
        </aside>
      </div>
    </div>
  );
}
