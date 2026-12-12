import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/**
 * Everything public is crawlable, including by AI search and assistant
 * crawlers (OAI-SearchBot, ChatGPT-User, PerplexityBot, Google-Extended, …):
 * the site benefits from being cited. API routes are excluded — they are POST
 * endpoints with no content to index.
 *
 * To opt out of AI *training* while staying visible in AI *search*, add rules
 * such as `{ userAgent: ['GPTBot', 'CCBot', 'Google-Extended'], disallow: '/' }`.
 * That is a business decision for the site owner, so it is not made here.
 *
 * The origin comes from SITE_URL, the same source as canonicals and the
 * sitemap; it used to be a second hard-coded copy.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: '/api/' }],
    sitemap: `${SITE_URL}/sitemap.xml`,

  };
}
