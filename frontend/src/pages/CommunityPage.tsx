import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { EmptyState, ErrorState } from "@/components/shared/States";
import LoginPromptDialog from "@/components/shared/LoginPromptDialog";
import ReviewCommentsModal from "@/components/reviews/ReviewCommentsModal";
import ReportReviewModal from "@/components/reviews/ReportReviewModal";
import CommunityTabs from "@/components/community/CommunityTabs";
import ActivityTypeFilter from "@/components/community/ActivityTypeFilter.tsx";
import FeedItemCard from "@/components/community/FeedItemCard";
import {
  CuratorsSidebarSkeleton,
  FeedItemSkeleton,
} from "@/components/community/FeedItemSkeleton";
import TopCuratorsCard from "@/components/community/TopCuratorsCard";
import MemberSearchCard from "@/components/community/MemberSearchCard";
import FollowingLoginPrompt from "@/components/community/FollowingLoginPrompt";
import {
  useCommunityFeed,
  useFollowUser,
  useToggleFeedReviewLike,
  useTopCurators,
} from "@/hooks/useCommunity";
import type {
  CommunityFeedItem,
  CommunityFeedTab,
  CommunityFeedTypeFilter,
  Review,
  TopCuratorItem,
} from "@/types/api";

type ReviewFeedEntry = Extract<CommunityFeedItem, { type: "review" }>;

const VALID_TABS = new Set<CommunityFeedTab>(["for_you", "following"]);
const VALID_TYPES = new Set<CommunityFeedTypeFilter>([
  "all",
  "review",
  "collection",
]);

function toModalReview(item: ReviewFeedEntry): Review {
  return {
    id: item.review.id,
    albumId: item.album?.id,
    rating: item.review.rating,
    body: item.review.body,
    createdAt: item.review.createdAt,
    updatedAt: item.review.updatedAt,
    likeCount: item.review.likeCount,
    commentCount: item.review.commentCount,
    likedByMe: item.review.likedByMe,
    author: item.actor,
  };
}

export default function CommunityPage() {
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get("tab") as CommunityFeedTab | null;
  const activeTab: CommunityFeedTab =
    tabParam && VALID_TABS.has(tabParam) ? tabParam : "for_you";

  const typeParam = searchParams.get("type") as CommunityFeedTypeFilter | null;
  const activeType: CommunityFeedTypeFilter =
    typeParam && VALID_TYPES.has(typeParam) ? typeParam : "all";

  const [loginPromptTitle, setLoginPromptTitle] = useState<string | null>(null);
  const [commentEntry, setCommentEntry] = useState<ReviewFeedEntry | null>(
    null
  );
  const [reportEntry, setReportEntry] = useState<ReviewFeedEntry | null>(null);

  const feedEnabled =
    activeTab === "for_you" || (!authLoading && Boolean(user));
  const feedQuery = useCommunityFeed(activeTab, activeType, feedEnabled);
  const curatorsQuery = useTopCurators();
  const followMutation = useFollowUser();
  const likeMutation = useToggleFeedReviewLike();

  const handleTabChange = (nextTab: CommunityFeedTab) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextTab === "for_you") next.delete("tab");
      else next.set("tab", nextTab);
      return next;
    });
  };

  const handleTypeChange = (nextType: CommunityFeedTypeFilter) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextType === "all") next.delete("type");
      else next.set("type", nextType);
      return next;
    });
  };

  const handleLike = (item: ReviewFeedEntry) => {
    if (!user) {
      setLoginPromptTitle("Log in to like reviews");
      return;
    }
    likeMutation.mutate({
      reviewId: item.review.id,
      likedByMe: item.review.likedByMe,
      albumId: item.album?.id,
    });
  };

  const handleComment = (item: ReviewFeedEntry) => {
    if (!user) {
      setLoginPromptTitle("Log in to comment on reviews");
      return;
    }
    setCommentEntry(item);
  };

  const handleReport = (item: ReviewFeedEntry) => {
    if (!user) {
      setLoginPromptTitle("Log in to report reviews");
      return;
    }
    setReportEntry(item);
  };

  const handleToggleFollow = (curator: TopCuratorItem) => {
    if (!user) {
      setLoginPromptTitle("Log in to follow curators");
      return;
    }
    followMutation.mutate({
      username: curator.username,
      isFollowing: curator.isFollowing,
    });
  };

  const items = feedQuery.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-navy-900">Community</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Feed (Kiri) */}
        <div className="space-y-4 lg:col-span-8">
          <CommunityTabs activeTab={activeTab} onChange={handleTabChange} />

          <ActivityTypeFilter value={activeType} onChange={handleTypeChange} />

          {authLoading && activeTab === "following" ? (
            <div className="space-y-4">
              <FeedItemSkeleton />
              <FeedItemSkeleton />
              <FeedItemSkeleton />
            </div>
          ) : activeTab === "following" && !user ? (
            <FollowingLoginPrompt />
          ) : feedQuery.isLoading ? (
            <div className="space-y-4">
              <FeedItemSkeleton />
              <FeedItemSkeleton />
              <FeedItemSkeleton />
            </div>
          ) : feedQuery.isError ? (
            <div className="rounded-xl border border-gray-300 bg-white shadow-sm">
              <ErrorState
                message="Failed to load community activity."
                onRetry={() => void feedQuery.refetch()}
              />
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-gray-300 bg-white p-6 text-center shadow-sm">
              {activeTab === "following" ? (
                <>
                  <EmptyState
                    title="Follow curators to see their activity here."
                    description="Discover active reviewers from the Top Curators list or the For you feed."
                  />
                  <button
                    type="button"
                    onClick={() => handleTabChange("for_you")}
                    className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
                  >
                    Browse For you
                  </button>
                </>
              ) : (
                <>
                  <EmptyState
                    title="No activity yet."
                    description="Explore the catalog and share the first review or collection log."
                  />
                  <Link
                    to="/catalog"
                    className="inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
                  >
                    Explore Catalog
                  </Link>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <FeedItemCard
                  key={item.id}
                  item={item}
                  currentUserId={user?.id}
                  likePending={likeMutation.isPending}
                  onLike={handleLike}
                  onComment={handleComment}
                  onReport={handleReport}
                />
              ))}

              <div className="pt-2 text-center">
                {feedQuery.hasNextPage ? (
                  <button
                    type="button"
                    disabled={feedQuery.isFetchingNextPage}
                    onClick={() => void feedQuery.fetchNextPage()}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 shadow-sm transition hover:bg-page disabled:opacity-60"
                  >
                    {feedQuery.isFetchingNextPage ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <RefreshCw size={15} />
                    )}
                    Load More Activity
                  </button>
                ) : (
                  <p className="text-xs text-slate-600">
                    You&apos;re all caught up.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Kanan */}
        <aside className="space-y-4 lg:col-span-4">
          <MemberSearchCard />

          {authLoading ? (
            <CuratorsSidebarSkeleton />
          ) : (
            <TopCuratorsCard
              curators={curatorsQuery.data ?? []}
              isLoading={curatorsQuery.isLoading}
              isError={curatorsQuery.isError}
              currentUserId={user?.id}
              followPending={followMutation.isPending}
              onRetry={() => void curatorsQuery.refetch()}
              onToggleFollow={handleToggleFollow}
            />
          )}
        </aside>
      </div>

      {/* Modals dari K-3 */}
      <LoginPromptDialog
        open={Boolean(loginPromptTitle)}
        onOpenChange={(open) => !open && setLoginPromptTitle(null)}
        title={loginPromptTitle ?? "Log in to continue"}
      />

      <ReviewCommentsModal
        albumId={commentEntry?.album?.id ?? ""}
        review={commentEntry ? toModalReview(commentEntry) : null}
        onClose={() => {
          setCommentEntry(null);
          void queryClient.invalidateQueries({ queryKey: ["community-feed"] });
        }}
        onRequireLogin={() => {
          setCommentEntry(null);
          setLoginPromptTitle("Log in to comment on reviews");
        }}
      />

      <ReportReviewModal
        review={reportEntry ? toModalReview(reportEntry) : null}
        onClose={() => setReportEntry(null)}
      />
    </div>
  );
}