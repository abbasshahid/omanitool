import type { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo';
import { getToolContent } from './content';
import { getTool, toolPath, type Tool } from './registry';

/**
 * Everything a tool's `page.tsx` needs, resolved from the registry and the
 * content module, so a new tool page is a few lines and cannot drift.
 */
export function toolPage(id: string): { tool: Tool; metadata: Metadata } {
  const tool = getTool(id);
  const content = getToolContent(id);
  if (!tool) throw new Error(`No live tool "${id}" in the registry.`);
  if (!content) throw new Error(`No page content for "${id}" in src/lib/tools/content.ts.`);
  return {
    tool,
    metadata: constructMetadata({
      title: content.title,
      description: content.description,
      canonical: toolPath(tool),
    }),
  };
}
