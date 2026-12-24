import { useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon, News01Icon } from "@hugeicons/core-free-icons";
import { errorMessage, timeAgo } from "../../lib/api";
import { cn } from "../../lib/utils";
import { SkeletonRow } from "../../components/ui/skeleton";
import logo from "../../assets/logo-mark.png";
import TopBar from "../_components/topbar";
import { EmptyState, PageBody, PillButton, Segmented } from "../_components/kit";
import { feedItems, useFeed, type FeedItem, type FeedPost, type NewsStory } from "./feed-data";

type Filter = "all" | "karevo" | "nigeria" | "world";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "karevo", label: "Karevo" },
  { value: "nigeria", label: "Nigeria" },
  { value: "world", label: "World" },
];

const REGION = { nigeria: "Nigeria", world: "World" } as const;

/** Posts longer than this fold behind "Read more". */
const FOLD_AT = 320;

const press = "transition-[transform,border-color] duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)]";

function shows(item: FeedItem, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "karevo") return item.kind === "post";
  return item.kind === "news" && item.region === filter;
}

export default function FeedPage() {
  const feed = useFeed();
  const [filter, setFilter] = useState<Filter>("all");
  const newsOn = feed.data?.newsOn ?? true;
  // With news switched off there's no filter to pick, so a remembered "Nigeria" mustn't leave the list empty.
  const active = newsOn ? filter : "all";
  const items = useMemo(() => feedItems(feed.data).filter((i) => shows(i, active)), [feed.data, active]);

  return (
    <div>
      <TopBar title="Feed" subtitle="Karevo news and health stories" />
      <PageBody className="!max-w-3xl">
        {newsOn && <Segmented value={filter} onChange={setFilter} options={FILTERS} className="max-w-full overflow-x-auto" />}

        {feed.isLoading ? (
          <div className="space-y-3" aria-label="Loading the feed">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="rounded-[28px] border border-cloud bg-card px-5 sm:px-6">
                <SkeletonRow className="py-5" />
              </div>
            ))}
          </div>
        ) : feed.isError ? (
          <EmptyState
            icon={News01Icon}
            title="Couldn't load the feed"
            body={errorMessage(feed.error)}
            action={
              <PillButton variant="secondary" onClick={() => feed.refetch()}>
                Try again
              </PillButton>
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={News01Icon}
            title={active === "karevo" ? "No posts from Karevo yet" : "Nothing here right now"}
            body={active === "karevo" ? "News and updates from the Karevo team will show up here." : "New stories arrive through the day. Check back later."}
          />
        ) : (
          <div className="space-y-3">
            {items.map((item) => (item.kind === "post" ? <PostCard key={`p-${item.id}`} post={item} /> : <StoryCard key={`n-${item.id}`} story={item} />))}
          </div>
        )}

        {newsOn && !feed.isLoading && !feed.isError && (
          <p className="px-1 text-12 leading-relaxed text-ink-soft">
            Health stories come from the sources named on them. Karevo doesn&apos;t write or check them, and they aren&apos;t medical
            advice: for your own health, talk to your clinic.
          </p>
        )}
      </PageBody>
    </div>
  );
}

function PostCard({ post }: { post: FeedPost }) {
  const [open, setOpen] = useState(false);
  const folds = post.body.length > FOLD_AT;
  return (
    <article className="rounded-[28px] border border-brand-200 bg-brand-50 p-5 dark:border-brand-800 dark:bg-brand-950/40 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-brand-100 dark:bg-brand-900">
          <img src={logo} alt="" className="h-full w-full object-contain p-2 dark:brightness-0 dark:invert" />
        </span>
        <p className="min-w-0 text-13 text-ink-soft">
          <span className="font-semibold text-ink">Karevo</span> · <span className="tabular-nums">{timeAgo(post.publishedAt)}</span>
        </p>
      </div>
      <h2 className="mt-3 text-17 font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{post.title}</h2>
      <p className={cn("mt-1.5 whitespace-pre-line text-15 leading-relaxed text-ink-soft [overflow-wrap:anywhere]", folds && !open && "line-clamp-5")}>
        {post.body}
      </p>
      {(folds || post.linkUrl) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          {folds && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="text-14 font-semibold text-brand-700 hover:text-brand-800 dark:text-brand-300 dark:hover:text-brand-200"
            >
              {open ? "Show less" : "Read more"}
            </button>
          )}
          {post.linkUrl && (
            <a
              href={post.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-14 font-semibold text-brand-700 hover:text-brand-800 dark:text-brand-300 dark:hover:text-brand-200"
            >
              Learn more
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} strokeWidth={2} />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>
      )}
    </article>
  );
}

function StoryCard({ story }: { story: NewsStory }) {
  return (
    // The title's link covers the whole card, so the card opens the story but reads as its title.
    <article
      className={cn(
        "group relative rounded-[28px] border border-cloud bg-card p-5 hover:border-brand-300 active:scale-[0.985] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 dark:hover:border-brand-700 sm:p-6",
        press,
      )}
    >
      <div className="flex items-center gap-2 text-12 text-ink-soft">
        <span className="min-w-0 truncate">
          <span className="font-semibold text-ink">{story.source}</span> · {REGION[story.region]} ·{" "}
          <span className="tabular-nums">{timeAgo(story.publishedAt)}</span>
        </span>
        <HugeiconsIcon
          icon={ArrowUpRight01Icon}
          size={16}
          strokeWidth={2}
          className="ml-auto shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
      </div>
      <h2 className="mt-2 text-16 font-semibold leading-snug text-ink [overflow-wrap:anywhere]">
        <a href={story.url} target="_blank" rel="noopener noreferrer" className="outline-none after:absolute after:inset-0 after:rounded-[28px]">
          {story.title}
          <span className="sr-only"> (opens {story.source} in a new tab)</span>
        </a>
      </h2>
      {story.summary && <p className="mt-1 line-clamp-3 text-14 leading-relaxed text-ink-soft [overflow-wrap:anywhere]">{story.summary}</p>}
    </article>
  );
}
