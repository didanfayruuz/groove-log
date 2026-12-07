import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { homeApi } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import AlbumCard from "@/components/shared/AlbumCard";
import {
  AlbumGridSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/States";
import { Skeleton } from "@/components/ui/skeleton";
import ExploreHero from "@/components/explore/ExploreHero";
import SectionHeader from "@/components/explore/SectionHeader";
import TodaysHits from "@/components/explore/TodaysHits";
import TopRatedList from "@/components/explore/TopRatedList";
import RecentReviewCard from "@/components/explore/RecentReviewCard";

export default function ExplorePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["home"],
    queryFn: () => homeApi.get({ albumLimit: 8, reviewLimit: 6 }),
    staleTime: 30_000,
  });

  const handleQuickAdd = () => {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    toast.info("Fitur tambah ke koleksi tersedia di halaman detail album");
  };

  const home = data?.data;

  return (
    <div className="space-y-10">
      <ExploreHero />

      <h1 className="text-3xl font-bold text-navy-900">Explore Music</h1>

      {isLoading && (
        <div className="space-y-10">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
          </div>
          <AlbumGridSkeleton count={5} />
          <Skeleton className="h-56 w-full rounded-xl" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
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
          <section>
            <SectionHeader title="Today's Hits" />
            <TodaysHits albums={home.todaysHits} />
          </section>

          <section>
            <SectionHeader title="Featured Albums" to="/catalog" />
            {home.featured.length === 0 ? (
              <div className="rounded-xl border border-gray-300 bg-white shadow-sm">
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

          <section>
            <SectionHeader
              title="Top Rated This Month"
              to="/catalog?sort=rating"
              actionLabel="View all"
            />
            <TopRatedList albums={home.topRatedThisMonth} />
          </section>

          <section>
            <SectionHeader title="Recent Reviews" to="/community" />
            {home.recentReviews.length === 0 ? (
              <div className="rounded-xl border border-gray-300 bg-white shadow-sm">
                <EmptyState
                  title="No reviews yet"
                  description="Be the first to share your thoughts on an album."
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {home.recentReviews.map((review) => (
                  <RecentReviewCard key={review.id} review={review} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}