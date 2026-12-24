import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";

/** A post from the Karevo team (written on the super admin Support page). */
export interface FeedPost {
  id: string;
  title: string;
  body: string;
  linkUrl: string | null;
  publishedAt: string;
}

/** A story from one of the API's health news sources. */
export interface NewsStory {
  id: string;
  source: string;
  region: "nigeria" | "world";
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
}

export interface Feed {
  posts: FeedPost[];
  news: NewsStory[];
  /** False while health news is switched off. */
  newsOn: boolean;
}

export type FeedItem = ({ kind: "post" } & FeedPost) | ({ kind: "news" } & NewsStory);

/** Posts and news in one list, newest first. */
export function feedItems(feed: Feed | undefined): FeedItem[] {
  if (!feed) return [];
  return [
    ...feed.posts.map((p) => ({ kind: "post" as const, ...p })),
    ...feed.news.map((n) => ({ kind: "news" as const, ...n })),
  ].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** Shared by the Feed page and the Home preview. The API refreshes news every 30 minutes. */
export function useFeed() {
  return useQuery({ queryKey: ["feed"], queryFn: () => api<Feed>("/feed"), staleTime: 5 * 60_000 });
}
