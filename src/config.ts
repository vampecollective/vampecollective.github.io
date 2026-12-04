/**
 * Site-wide configuration.
 *
 * SITE_URL is the canonical origin of the site. It feeds `site` in
 * astro.config.mjs (sitemap, canonical URLs, Open Graph). When the custom
 * domain is ready, change it here and add public/CNAME (see README).
 */
export const SITE_URL = 'https://vampecollective.github.io';

/**
 * Feature flags. A disabled feature produces no pages and no links.
 */
export const FEATURES = {
  /** Journal (blog): nav item, /journal pages and RSS feed. */
  journal: false,
} as const;

/**
 * Main navigation. `id` is the anchor of a section on the home page;
 * `href` is used for standalone pages. Items with `feature` appear only
 * when that flag is on.
 */
export type NavItem = {
  label: string;
  id?: string;
  href?: string;
  feature?: keyof typeof FEATURES;
};

export const NAV: NavItem[] = [
  { label: 'Manifesto', id: 'manifesto' },
  { label: 'Founders', id: 'founders' },
  { label: 'Labs', id: 'labs' },
  { label: 'Contact', id: 'contact' },
  { label: 'Journal', href: '/journal/', feature: 'journal' },
];
