/**
 * SEO quality gate. Each check here corresponds to a defect that actually
 * shipped: a sitemap listing 404s, a canonical pointing the blog at the
 * homepage, tool pages without copy, links to retired tools, and so on.
 * Runs with `npm test`; add a tool and these tell you what it is missing.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import { constructMetadata, generateSoftwareSchema, SITE_URL } from '@/lib/seo';
import { getAllPosts } from '@/lib/blog';
import { TOOL_CONTENT } from '@/lib/tools/content';
import {
  CATALOGUE_ALL,
  getActiveCategories,
  isIndexableCategory,
  TOOLS,
} from '@/lib/tools/registry';

const APP = join(process.cwd(), 'src', 'app');
const read = (path: string) => readFileSync(path, 'utf8');

/** Every public path that has a page or a static route handler. */
function routeExists(path: string): boolean {
  if (path === '/') return existsSync(join(APP, 'page.tsx'));
  const category = path.match(/^\/tools\/category\/([a-z-]+)$/);
  if (category) return getActiveCategories().some((entry) => entry.id === category[1]);
  const post = path.match(/^\/blog\/([a-z0-9-]+)$/);
  if (post) return existsSync(join(process.cwd(), 'src', 'content', 'blog', `${post[1]}.md`));
  return existsSync(join(APP, ...path.split('/').filter(Boolean), 'page.tsx'));
}

describe('tool page content', () => {
  it('exists for every live tool, and only for live tools', () => {
    const live = TOOLS.map((tool) => tool.id).sort();
    expect(Object.keys(TOOL_CONTENT).sort()).toEqual(live);
  });

  it('has a distinct, reasonably sized title for every tool', () => {
    const titles = Object.values(TOOL_CONTENT).map((entry) => entry.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const title of titles) {
      expect(title.length, title).toBeLessThanOrEqual(70);
      expect(title, title).toMatch(/OmniTool$/);
    }
  });

  it('has a distinct 70–160 character meta description for every tool', () => {
    const descriptions = Object.values(TOOL_CONTENT).map((entry) => entry.description);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const description of descriptions) {
      expect(description.length, description).toBeGreaterThanOrEqual(70);
      expect(description.length, description).toBeLessThanOrEqual(160);
    }
  });

  it('gives every tool real instructions and questions', () => {
    for (const [id, entry] of Object.entries(TOOL_CONTENT)) {
      expect(entry.steps.length, id).toBeGreaterThanOrEqual(3);
      expect(entry.faq.length, id).toBeGreaterThanOrEqual(3);
      const questions = entry.faq.map((faq) => faq.question);
      expect(new Set(questions).size, id).toBe(questions.length);
    }
  });

  it('renders every tool page through the shared shell and metadata helper', () => {
    for (const tool of TOOLS) {
      const page = read(join(APP, 'tools', tool.id, 'page.tsx'));
      expect(page, tool.id).toContain(`toolPage('${tool.id}')`);
      expect(page, tool.id).toContain('<ToolShell');
    }
  });

  it('keeps H1s out of tool clients — ToolShell renders the only one', () => {
    const dir = join(process.cwd(), 'src', 'components', 'tools');
    for (const file of readdirSync(dir)) {
      expect(read(join(dir, file)), file).not.toMatch(/<h1[\s>]/);
    }
  });
});

describe('sitemap', () => {
  const entries = sitemap();
  const paths = entries.map((entry) => entry.url.replace(SITE_URL, '') || '/');

  it('lists every URL once, on the canonical origin', () => {
    expect(new Set(paths).size).toBe(paths.length);
    for (const entry of entries) expect(entry.url.startsWith(`${SITE_URL}/`), entry.url).toBe(true);
  });

  it('only lists routes that exist', () => {
    for (const path of paths) expect(routeExists(path), path).toBe(true);
  });

  it('includes every live tool and no planned one', () => {
    for (const tool of TOOLS) expect(paths).toContain(`/tools/${tool.id}`);
    for (const tool of CATALOGUE_ALL.filter((entry) => entry.status === 'planned')) {
      expect(paths).not.toContain(`/tools/${tool.id}`);
    }
  });

  it('leaves out categories too thin to index', () => {
    for (const category of getActiveCategories()) {
      const listed = paths.includes(`/tools/category/${category.id}`);
      expect(listed, category.id).toBe(isIndexableCategory(category.id));
    }
  });

  it('does not stamp every URL with the build time', () => {
    const stamped = entries.filter((entry) => entry.lastModified);
    expect(stamped.every((entry) => entry.url.includes('/blog/'))).toBe(true);
  });
});

describe('robots.txt', () => {
  const config = robots();
  it('points at the sitemap on the canonical origin and keeps the API out', () => {
    expect(config.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    expect(rules.some((rule) => rule.disallow === '/api/' || rule.disallow?.includes('/api/'))).toBe(true);
    expect(rules.some((rule) => rule.disallow === '/')).toBe(false);
  });
});

describe('metadata', () => {
  it('sets no canonical by default, so routes never inherit the homepage one', () => {
    expect(constructMetadata().alternates).toBeUndefined();
  });

  it('builds absolute canonicals, with a trailing slash only for the root', () => {
    expect(constructMetadata({ canonical: '/' }).alternates?.canonical).toBe(`${SITE_URL}/`);
    expect(constructMetadata({ canonical: '/blog' }).alternates?.canonical).toBe(`${SITE_URL}/blog`);
  });

  it('keeps noindex pages followable', () => {
    expect(constructMetadata({ noIndex: true }).robots).toEqual({ index: false, follow: true });
  });

  it('every page that sets metadata by hand still gets a canonical', () => {
    // Pages that build their own Metadata object must pass a canonical.
    const files = ['blog/page.tsx', 'blog/[slug]/page.tsx', 'privacy/page.tsx', 'terms/page.tsx', 'donate/page.tsx'];
    for (const file of files) expect(read(join(APP, file)), file).toMatch(/canonical:/);
  });
});

describe('structured data', () => {
  it('never claims ratings or reviews the site does not have', () => {
    const schema = JSON.stringify(generateSoftwareSchema({ ...TOOLS[0], path: '/tools/x' }));
    expect(schema).not.toMatch(/aggregateRating|review/i);
  });
});

describe('internal links', () => {
  it('only link to tool pages that exist', () => {
    const live = new Set(TOOLS.map((tool) => tool.id));
    const sources = [
      ...readdirSync(join(process.cwd(), 'src', 'components'), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.tsx'))
        .map((entry) => join(entry.parentPath, entry.name)),
      ...readdirSync(join(process.cwd(), 'src', 'content', 'blog')).map((file) =>
        join(process.cwd(), 'src', 'content', 'blog', file),
      ),
    ];
    for (const file of sources) {
      for (const [, slug] of read(file).matchAll(/["'(]\/tools\/([a-z0-9-]+)["')]/g)) {
        if (slug === 'category') continue;
        expect(live.has(slug), `${file} links to /tools/${slug}`).toBe(true);
      }
    }
  });
});

describe('privacy claim', () => {
  // The site promises files are never uploaded. Only the media extractor may
  // call our API, and it sends a URL, never a file.
  it('no file tool calls a server endpoint', () => {
    const dir = join(process.cwd(), 'src', 'components', 'tools');
    for (const file of readdirSync(dir)) {
      if (file === 'MediaDownloaderClient.tsx') continue;
      expect(read(join(dir, file)), file).not.toMatch(/fetch\(\s*['"`]\/api\//);
    }
  });

  it('the media route never shells out', () => {
    const route = read(join(APP, 'api', 'media', 'scrape', 'route.ts'));
    expect(route).not.toMatch(/child_process|exec\(|spawn\(/);
  });
});

describe('blog images', () => {
  // The site promises no third-party requests. A remote cover image (Unsplash)
  // was being preloaded on every tool page through link prefetching.
  it('self-hosts every cover image', () => {
    for (const post of getAllPosts()) {
      expect(post.coverImage, post.slug).toMatch(/^\/blog\//);
      expect(existsSync(join(process.cwd(), 'public', post.coverImage)), post.coverImage).toBe(true);
    }
  });
});
