import type { MetadataRoute } from 'next';
import { getActiveCategories, isIndexableCategory, TOOLS, toolPath } from '@/lib/tools/registry';
import { SITE_URL } from '@/lib/seo';
import { getAllPosts } from '@/lib/blog';

/**
 * Only URLs that return 200, are canonical and are indexable belong here.
 *
 * - Categories come from getActiveCategories(), not CATEGORIES: listing every
 *   defined category put /tools/category/text and /developer in the sitemap
 *   while both returned 404.
 * - No `lastModified: new Date()`. Stamping every URL with the build time tells
 *   crawlers everything changed on every deploy, which teaches them to ignore
 *   the field. Blog posts carry their real date; other pages omit it.
 * - `changefreq` and `priority` are omitted: Google ignores both.
 *
 * sitemap.test.ts checks every entry against the routes that actually exist.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ['/', '/blog', '/donate', '/privacy', '/terms'];

  const categoryRoutes = getActiveCategories()
    .filter((category) => isIndexableCategory(category.id))
    .map((category) => `/tools/category/${category.id}`);

  const toolRoutes = TOOLS.map(toolPath);

  let posts: MetadataRoute.Sitemap = [];
  try {
    posts = getAllPosts().map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      ...(post.date ? { lastModified: new Date(post.date) } : {}),
    }));
  } catch {
    // The blog directory is optional; an empty list is a fine sitemap.
  }

  return [
    ...[...staticRoutes, ...categoryRoutes, ...toolRoutes].map((path) => ({
      url: path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`,
    })),
    ...posts,
  ];
}
