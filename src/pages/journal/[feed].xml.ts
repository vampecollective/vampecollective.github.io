import rss from '@astrojs/rss';
import type { APIRoute, GetStaticPaths } from 'astro';
import { FEATURES } from '../../config';
import { getPublishedPosts, postUrl } from '../../lib/journal';
import site from '../../data/site.json';

// /journal/rss.xml — generated only when the Journal is on.
export const getStaticPaths = (() => {
  return FEATURES.journal ? [{ params: { feed: 'rss' } }] : [];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async (context) => {
  const posts = await getPublishedPosts();
  return rss({
    title: `${site.name} — ${site.journal.title}`,
    description: site.journal.description,
    site: context.site!,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.summary,
      pubDate: post.data.date,
      link: postUrl(post),
      categories: post.data.tags,
    })),
  });
};
