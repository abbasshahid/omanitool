import type { Metadata } from 'next';

/**
 * One canonical origin for the whole site. Set NEXT_PUBLIC_SITE_URL in Vercel to
 * the production domain; the fallback matches the current deployment so
 * canonicals and the sitemap can never drift apart again.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://omanitool.vercel.app'
).replace(/\/$/, '');

export const SITE_NAME = 'OmniTool';

interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  ogImage?: string;
  noIndex?: boolean;
}

const DEFAULT_TITLE = 'OmniTool — free PDF and image tools that run in your browser';
const DEFAULT_DESCRIPTION =
  'Merge, split, convert, compress and sign PDFs, and resize or compress images. Every file tool runs on your own device, so nothing is uploaded.';

export function constructMetadata({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  canonical,
  ogImage,
  noIndex = false,
}: SEOProps = {}): Metadata {
  // No default canonical. The root layout calls this with no arguments, and
  // Next.js lets child routes inherit `alternates`, so a default of '/' made
  // every page without its own canonical (the blog, for one) declare itself a
  // duplicate of the homepage.
  const url = canonical === undefined ? undefined : canonical === '/' ? `${SITE_URL}/` : `${SITE_URL}${canonical}`;

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      title,
      description,
      ...(url ? { url } : {}),
      siteName: SITE_NAME,
      type: 'website',
      // Omitted on purpose when no override is given: `app/opengraph-image.tsx`
      // generates the card at build time and Next injects it. Pointing at a
      // hand-maintained /og-image.png previously produced a 404 preview.
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
    // noindex pages are still followed, so links on them keep passing value.
    robots: { index: !noIndex, follow: true },
    // `apple-icon.tsx` supplies the touch icon; only the favicon is a real file.
    icons: { icon: '/favicon.ico', shortcut: '/favicon.ico' },
  };
}

/**
 * Stable identifiers, so every page's JSON-LD refers to the same site and
 * publisher entities instead of describing them afresh (and inconsistently).
 */
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const SITE_DESCRIPTION =
  'Free PDF and image tools that run in your web browser. Files are processed on your own device and are not uploaded. No account needed.';

/** Site-wide entities, emitted once on the homepage. */
export function generateSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORGANIZATION_ID,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/apple-icon`, width: 180, height: 180 },
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        description: SITE_DESCRIPTION,
        inLanguage: 'en',
        publisher: { '@id': ORGANIZATION_ID },
      },
    ],
  };
}

export function generateBreadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path === '/' ? '/' : item.path}`,
    })),
  };
}

/**
 * Structured data for a tool page.
 *
 * Deliberately carries no `aggregateRating`. An earlier version claimed 4.8
 * stars from 1,250 ratings for every tool, which was invented — Google treats
 * fabricated review markup as spam, and it is not true. Without real ratings a
 * tool is not eligible for Google's software rich result; the markup is still
 * accurate entity data for search engines and AI systems.
 */
export function generateSoftwareSchema(tool: {
  name: string;
  description: string;
  path?: string;
  id?: string;
  usesNetwork?: boolean;
}) {
  const path = tool.path ?? `/tools/${tool.id ?? ''}`;
  const url = `${SITE_URL}${path}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${url}#app`,
    name: tool.name,
    description: tool.description,
    url,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript and a current web browser.',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORGANIZATION_ID },
  };
}

/** FAQ markup, generated only from questions actually shown on the page. */
export function generateFaqSchema(faq: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((entry) => ({
      '@type': 'Question',
      name: entry.question,
      acceptedAnswer: { '@type': 'Answer', text: entry.answer },
    })),
  };
}
