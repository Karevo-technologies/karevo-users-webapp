import { useNavigate } from "react-router-dom";
import { Megaphone01Icon, News01Icon } from "@hugeicons/core-free-icons";
import { timeAgo } from "../../lib/api";
import { SkeletonRow } from "../../components/ui/skeleton";
import { Avatar, Panel } from "../_components/kit";
import { feedItems, useFeed, type FeedItem } from "./feed-data";

const SHOWN = 3;
const row = "flex w-full items-center gap-4 rounded-xl py-3.5 text-left transition-opacity hover:opacity-80";

/** The newest three Feed items on Home. Hidden when there's nothing to show or the feed can't load. */
export default function FeedPreview() {
  const navigate = useNavigate();
  const feed = useFeed();
  const items = feedItems(feed.data).slice(0, SHOWN);
  if (feed.isError || (!feed.isLoading && items.length === 0)) return null;

  return (
    <Panel title="Feed" description="Karevo news and health stories" onSeeAll={() => navigate("/dashboard/feed")}>
      {feed.isLoading ? (
        <>
          <SkeletonRow />
          <SkeletonRow />
        </>
      ) : (
        items.map((item) => <PreviewRow key={`${item.kind}-${item.id}`} item={item} onOpenFeed={() => navigate("/dashboard/feed")} />)
      )}
    </Panel>
  );
}

function PreviewRow({ item, onOpenFeed }: { item: FeedItem; onOpenFeed: () => void }) {
  const body = (
    <>
      <Avatar icon={item.kind === "post" ? Megaphone01Icon : News01Icon} tone={item.kind === "post" ? "brand" : "neutral"} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-15 font-medium text-ink [overflow-wrap:anywhere]">{item.title}</span>
        <span className="block truncate text-13 text-ink-soft">
          {item.kind === "post" ? "Karevo" : item.source} · {timeAgo(item.publishedAt)}
        </span>
      </span>
    </>
  );
  // A story opens on its source's site; a Karevo post is read in full on the Feed page.
  return item.kind === "news" ? (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className={row}>
      {body}
      <span className="sr-only">(opens {item.source} in a new tab)</span>
    </a>
  ) : (
    <button type="button" onClick={onOpenFeed} className={row}>
      {body}
    </button>
  );
}
