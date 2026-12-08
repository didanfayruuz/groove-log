import ReviewFeedCard from "@/components/community/ReviewFeedCard";
import CollectionLogFeedCard from "@/components/community/CollectionLogFeedCard";
import type { CommunityFeedItem } from "@/types/api";

type ReviewFeedEntry = Extract<CommunityFeedItem, { type: "review" }>;

interface FeedItemCardProps {
  item: CommunityFeedItem;
  currentUserId?: string;
  likePending?: boolean;
  onLike: (item: ReviewFeedEntry) => void;
  onComment: (item: ReviewFeedEntry) => void;
  onReport: (item: ReviewFeedEntry) => void;
}

export default function FeedItemCard({
  item,
  currentUserId,
  likePending,
  onLike,
  onComment,
  onReport,
}: FeedItemCardProps) {
  if (item.type === "collection_log") {
    return <CollectionLogFeedCard item={item} />;
  }

  return (
    <ReviewFeedCard
      item={item}
      currentUserId={currentUserId}
      likePending={likePending}
      onLike={onLike}
      onComment={onComment}
      onReport={onReport}
    />
  );
}