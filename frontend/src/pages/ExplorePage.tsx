import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { homeApi } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useAlbumDetail, useMyLibraryStatus } from "@/hooks/useAlbumDetail";
import { useToggleFeedReviewLike } from "@/hooks/useCommunity";
import type { Album, HomeReviewItem, Review } from "@/types/api";
import AlbumCard from "@/components/shared/AlbumCard";
import {
  AlbumGridSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/States";
import { Skeleton } from "@/components/ui/skeleton";
import AddToCollectionModal from "@/components/album/AddToCollectionModal";
import ExploreHero from "@/components/explore/ExploreHero";
import SectionHeader from "@/components/explore/SectionHeader";
import TodaysHits from "@/components/explore/TodaysHits";
import TopRatedList from "@/components/explore/TopRatedList";
import RecentReviewCard from "@/components/explore/RecentReviewCard";
import LoginPromptDialog from "@/components/shared/LoginPromptDialog";
import ReviewCommentsModal from "@/components/reviews/ReviewCommentsModal";
import ReportReviewModal from "@/components/reviews/ReportReviewModal";

type ReviewWithExtras = HomeReviewItem & {
  likeCount?: number;
  commentCount?: number;
  likedByMe?: boolean;
};

function toModalReview(review: ReviewWithExtras): Review {
  return {
    ...review,
    albumId: review.album?.id,
    likeCount: review.likeCount ?? 0,
    commentCount: review.commentCount ?? 0,
    likedByMe: review.likedByMe ?? false,
  };
}

export default function ExplorePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [loginPromptTitle, setLoginPromptTitle] = useState<string | null>(null);
  const [quickAddAlbum, setQuickAddAlbum] = useState<Album | null>(null);
  const [commentReview, setCommentReview] = useState<ReviewWithExtras | null>(null);
  const [reportReview, setReportReview] = useState<ReviewWithExtras | null>(null);

  const likeMutation = useToggleFeedReviewLike();

  const quickAddDetailQuery = useAlbumDetail(quickAddAlbum?.id ?? "");
  const quickAddLibraryQuery = useMyLibraryStatus(
    quickAddAlbum?.id ?? "",
    Boolean(user && quickAddAlbum)
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["home"],
    queryFn: () => homeApi.get({ albumLimit: 12, reviewLimit: 4 }),
    staleTime: 30_000,
  });

  const handleQuickAdd = (album: Album) => {
    if (!user) {
      setLoginPromptTitle("Log in to add albums to your collection");
      return;
    }
    setQuickAddAlbum(album);
  };

  // Menangani Like pada Recent Reviews
  const handleLike = (review: ReviewWithExtras) => {
    if (!user) {
      setLoginPromptTitle("Log in to like reviews");
      return;
    }

    likeMutation.mutate(
      {
        reviewId: review.id,
        likedByMe: review.likedByMe ?? false,
        albumId: review.album?.id,
      },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["home"] });
        },
      }
    );
  };

  // Menangani Comment pada Recent Reviews
  const handleComment = (review: ReviewWithExtras) => {
    if (!user) {
      setLoginPromptTitle("Log in to comment on reviews");
      return;
    }

    setCommentReview(review);
  };

  // Menangani Report pada Recent Reviews
  const handleReport = (review: ReviewWithExtras) => {
    if (!user) {
      setLoginPromptTitle("Log in to report reviews");
      return;
    }

    setReportReview(review);
  };

  const home = data?.data;

  // Gabungkan featured & todaysHits tanpa duplikat untuk kolase Slide 1
  const heroAlbums = useMemo<Album[]>(() => {
    if (!home) return [];
    const merged = [
      ...home.featured,
      ...home.todaysHits,
      ...home.topRatedThisMonth,
    ];
    const seen = new Set<string>();
    const unique: Album[] = [];
    for (const album of merged) {
      if (!seen.has(album.id)) {
        seen.add(album.id);
        unique.push(album);
      }
    }
    // Prioritaskan album yang punya cover art agar kolase terlihat penuh
    return unique.sort((a, b) => {
      const aHasCover = Boolean(a.coverUrl || a.fallbackCoverUrl) ? 1 : 0;
      const bHasCover = Boolean(b.coverUrl || b.fallbackCoverUrl) ? 1 : 0;
      return bHasCover - aHasCover;
    });
  }, [home]);

  // Pilih album unggulan untuk Slide 2 (Spotlight)
  const spotlightAlbum = useMemo<Album | null>(() => {
    if (!home) return null;
    const pool = [...home.todaysHits, ...home.featured];
    return (
      pool.find((album) => Boolean(album.coverUrl || album.fallbackCoverUrl)) ??
      pool[0] ??
      null
    );
  }, [home]);

  return (
    <div className="space-y-8 pb-6">
      <ExploreHero
        featuredAlbums={heroAlbums}
        spotlightAlbum={spotlightAlbum}
        isLoadingAlbums={isLoading}
      />

      <div className="space-y-9">
        <h1 className="text-3xl font-bold tracking-tight text-navy-900">
          Explore Music
        </h1>

        {isLoading && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </div>
            <AlbumGridSkeleton count={5} />
            <Skeleton className="h-64 w-full rounded-xl" />
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Skeleton className="h-48 w-full rounded-xl" />
              <Skeleton className="h-48 w-full rounded-xl" />
            </div>
          </div>
        )}

        {isError && (
          <ErrorState
            message="Failed to load Explore content. Please try again."
            onRetry={() => void refetch()}
          />
        )}

        {!isLoading && !isError && home && (
          <>
            <section className="space-y-4">
              <SectionHeader title="Today's Hits" to="/catalog" />
              <TodaysHits albums={home.todaysHits.slice(0, 2)} />
            </section>

            <section className="space-y-4">
              <SectionHeader title="Featured Albums" to="/catalog" />
              {home.featured.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                  <EmptyState
                    title="No featured albums yet"
                    description="Check back soon or browse the full catalog."
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {home.featured.slice(0, 5).map((album) => (
                    <AlbumCard
                      key={album.id}
                      album={album}
                      hideTypeBadge
                      onQuickAdd={handleQuickAdd}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <SectionHeader
                title="Top Rated This Month"
                to="/catalog?sort=rating"
              />
              <TopRatedList albums={home.topRatedThisMonth.slice(0, 12)} />
            </section>

            <section className="space-y-4">
              <SectionHeader title="Recent Reviews" to="/community" />
              {home.recentReviews.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                  <EmptyState
                    title="No reviews yet"
                    description="Be the first to share your thoughts on an album."
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {home.recentReviews.slice(0, 4).map((review) => (
                    <RecentReviewCard
                      key={review.id}
                      review={review}
                      currentUserId={user?.id}
                      likePending={likeMutation.isPending}
                      onLike={handleLike}
                      onComment={handleComment}
                      onReport={handleReport}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Quick Add to Collection Modal */}
      {quickAddAlbum && (
        <AddToCollectionModal
          open={Boolean(quickAddAlbum)}
          onOpenChange={(open) => !open && setQuickAddAlbum(null)}
          album={quickAddDetailQuery.data ?? quickAddAlbum}
          existingItem={quickAddLibraryQuery.data?.collectionItem ?? null}
        />
      )}

      {/* Login Prompt */}
      <LoginPromptDialog
        open={Boolean(loginPromptTitle)}
        onOpenChange={(open) => !open && setLoginPromptTitle(null)}
        title={loginPromptTitle ?? "Log in to continue"}
      />

      {/* Review Comments Modal */}
      <ReviewCommentsModal
        albumId={commentReview?.album?.id ?? ""}
        review={commentReview ? toModalReview(commentReview) : null}
        onClose={() => {
          setCommentReview(null);
          void queryClient.invalidateQueries({ queryKey: ["home"] });
          void queryClient.invalidateQueries({ queryKey: ["community-feed"] });
        }}
        onRequireLogin={() => {
          setCommentReview(null);
          setLoginPromptTitle("Log in to comment on reviews");
        }}
      />

      {/* Report Review Modal */}
      <ReportReviewModal
        review={reportReview ? toModalReview(reportReview) : null}
        onClose={() => setReportReview(null)}
      />
    </div>
  );
}