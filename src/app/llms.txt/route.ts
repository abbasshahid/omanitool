import { getActiveCategories, getGroupedTools, toolPath } from '@/lib/tools/registry';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo';

/**
 * /llms.txt — a plain-Markdown summary of the site for language-model tools,
 * following the proposal at https://llmstxt.org.
 *
 * This is an experimental convention, not a search-engine requirement: no major
 * AI search provider has committed to reading it, and it guarantees nothing.
 * It is kept because it is cheap and, being generated from the registry, it
 * cannot drift from what the site actually offers.
 */
export const dynamic = 'force-static';

export function GET() {
  const lines: string[] = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    'Facts that apply to every tool unless noted:',
    '',
    '- Free to use. No account or registration.',
    '- PDF and image tools process files in the browser; files are not uploaded to a server.',
    '- OCR PDF and Background Remover download an engine or model from a CDN on first use; files are still not uploaded.',
    '- Page Media Extractor sends the web address you enter to our server, which fetches that public page.',
    '',
  ];

  for (const category of getActiveCategories()) {
    lines.push(`## ${category.label} tools`, '');
    for (const { tools } of getGroupedTools(category.id)) {
      for (const tool of tools) {
        lines.push(`- [${tool.name}](${SITE_URL}${toolPath(tool)}): ${tool.description}`);
      }
    }
    lines.push('');
  }

  lines.push(
    '## Optional',
    '',
    `- [Privacy policy](${SITE_URL}/privacy): how files and data are handled`,
    `- [Blog](${SITE_URL}/blog)`,
    '',
  );

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
