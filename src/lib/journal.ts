import { getCollection, type CollectionEntry } from 'astro:content';
import { FEATURES } from '../config';

export type Post = CollectionEntry<'journal'>;

/**
 * Published posts, newest first. Empty while the Journal is switched off,
 * so no page, feed or link is generated.
 */
export async function getPublishedPosts(): Promise<Post[]> {
  if (!FEATURES.journal) return [];
  const posts = await getCollection('journal', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function postUrl(post: Post): string {
  return `/journal/${post.id}/`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
