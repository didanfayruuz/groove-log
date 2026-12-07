import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Lock, MapPin, Pencil, UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { ApiError, communityApi, profileApi, reviewsApi } from "@/services/api";
import type { ReviewListParams } from "@/types/api";
import UserAvatar from "@/components/shared/UserAvatar";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import FollowersModal from "@/features/profile/components/FollowersModal";
import EditProfileDialog from "@/features/profile/components/EditProfileDialog";

type ProfileTab = "reviews" | "collection" | "wishlist";

function formatJoinDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export default function ProfilePage() {
  const { username: routeUsername } = useParams<{ username?: string }>();
  const { user: currentUser, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isOwnRoute = !routeUsername;
  const targetUsername = routeUsername ?? currentUser?.username;

  const [activeTab, setActiveTab] = useState<ProfileTab>("reviews");
  const [reviewSort, setReviewSort] = useState<ReviewListParams["sort"]>("newest");
  const [reviewPage, setReviewPage] = useState(1);
  const [collectionPage, setCollectionPage] = useState(1);
  const [wishlistPage, setWishlistPage] = useState(1);
  const [followModalMode, setFollowModalMode] = useState<"followers" | "following" | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    setActiveTab("reviews");
    setReviewPage(1);
    setCollectionPage(1);
    setWishlistPage(1);
  }, [targetUsername]);

  const {
    data: profile,
    isLoading: profileLoading,
    isError: profileError,
    error: profileErrObj,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ["profile", targetUsername],
    queryFn: () => profileApi.getByUsername(targetUsername!),
    enabled: Boolean(targetUsername),
    retry: false,
  });

  const canViewContent = Boolean(profile && profile.access === "full");
  const showWishlistTab = Boolean(profile && (isOwnRoute || profile.isOwner));

  const reviewsQuery = useQuery({
    queryKey: ["profile-reviews", profile?.username, isOwnRoute, reviewSort, reviewPage],
    queryFn: () =>
      isOwnRoute
        ? reviewsApi.myReviews({ sort: reviewSort, page: reviewPage, limit: 10 })
        : reviewsApi.byUser(profile!.username, { sort: reviewSort, page: reviewPage, limit: 10 }),
    enabled: canViewContent && activeTab === "reviews",
  });

  const collectionQuery = useQuery({
    queryKey: ["profile-collection", profile?.username, collectionPage],
    queryFn: () =>
      profileApi.getUserCollection(profile!.username, { page: collectionPage, limit: 12 }),
    enabled: canViewContent && activeTab === "collection",
    retry: false,
  });

  const wishlistQuery = useQuery({
    queryKey: ["profile-wishlist", wishlistPage],
    queryFn: () => profileApi.getMyWishlist({ page: wishlistPage, limit: 12 }),
    enabled: canViewContent && showWishlistTab && activeTab === "wishlist",
  });

  const followMutation = useMutation({
    mutationFn: (currentlyFollowing: boolean) =>
      currentlyFollowing
        ? communityApi.unfollow(profile!.username)
        : communityApi.follow(profile!.username),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", targetUsername] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["community-feed"] });
      queryClient.invalidateQueries({ queryKey: ["top-curators"] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Gagal memperbarui status follow.");
    },
  });

  if (isOwnRoute && !authLoading && !currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (authLoading || profileLoading) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-2xl border border-gray-200 bg-white" />
        <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-white" />
      </div>
    );
  }

  if (profileError || !profile) {
    const message =
      profileErrObj instanceof ApiError && profileErrObj.status === 404
        ? "Pengguna tidak ditemukan."
        : "Gagal memuat profil pengguna.";
    return <ErrorState message={message} onRetry={() => refetchProfile()} />;
  }

  const followersCount = profile.followerCount ?? profile.stats?.followers ?? 0;
  const followingCount = profile.followingCount ?? profile.stats?.following ?? 0;

  const isCollectionPrivate =
    collectionQuery.error instanceof ApiError &&
    (collectionQuery.error.status === 403 || collectionQuery.error.code === "COLLECTION_PRIVATE");

  return (
    <div className="space-y-6">
      {/* Header Profile Card */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <UserAvatar
              username={profile.username}
              displayName={profile.displayName}
              avatarUrl={profile.avatarUrl}
              size="lg"
            />

            <div className="space-y-1.5">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-navy-950">
                  {profile.displayName?.trim() || profile.username}
                </h1>
                <p className="text-sm text-slate-500">@{profile.username}</p>
              </div>

              {profile.bio && <p className="max-w-xl text-sm text-navy-900">{profile.bio}</p>}

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                {profile.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={14} />
                    {profile.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar size={14} />
                  Joined {formatJoinDate(profile.joinedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            {profile.isOwner ? (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 transition hover:bg-gray-50"
              >
                <Pencil size={15} />
                Edit Profile
              </button>
            ) : (
              <button
                type="button"
                disabled={followMutation.isPending}
                onClick={() => {
                  if (!currentUser) {
                    navigate("/login");
                    return;
                  }
                  followMutation.mutate(profile.isFollowing);
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${
                  profile.isFollowing
                    ? "border border-gray-300 bg-white text-navy-900 hover:bg-gray-50"
                    : "bg-brand text-white hover:bg-brand-dark"
                }`}
              >
                {profile.isFollowing ? (
                  <>
                    <UserCheck size={15} />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus size={15} />
                    Follow
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Statistik (hanya jika akses full) */}
        {canViewContent && profile.stats && (
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-gray-100 pt-5 sm:flex sm:flex-wrap sm:gap-8">
            <div>
              <p className="text-lg font-bold text-navy-950">{profile.stats.reviews}</p>
              <p className="text-xs text-slate-500">Reviews</p>
            </div>

            {profile.stats.collection !== null && (
              <div>
                <p className="text-lg font-bold text-navy-950">{profile.stats.collection}</p>
                <p className="text-xs text-slate-500">Collection</p>
              </div>
            )}

            {profile.isOwner && profile.stats.wishlist !== null && (
              <div>
                <p className="text-lg font-bold text-navy-950">{profile.stats.wishlist}</p>
                <p className="text-xs text-slate-500">Wishlist</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setFollowModalMode("followers")}
              className="text-left transition hover:opacity-75"
            >
              <p className="text-lg font-bold text-navy-950">{followersCount}</p>
              <p className="text-xs text-slate-500">Followers</p>
            </button>

            <button
              type="button"
              onClick={() => setFollowModalMode("following")}
              className="text-left transition hover:opacity-75"
            >
              <p className="text-lg font-bold text-navy-950">{followingCount}</p>
              <p className="text-xs text-slate-500">Following</p>
            </button>
          </div>
        )}
      </section>

      {/* Restricted Private Profile State */}
      {!canViewContent ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-slate-500">
            <Lock size={22} />
          </div>
          <h2 className="text-lg font-bold text-navy-950">This profile is private</h2>
          <p className="max-w-md text-sm text-slate-500">
            Pengguna ini menyembunyikan aktivitas review, koleksi, dan statistik profilnya.
          </p>
        </section>
      ) : (
        <>
          {/* Top Genres Visualization */}
          {profile.topGenres && profile.topGenres.length > 0 && (
            <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
              <h2 className="mb-4 text-base font-bold text-navy-950">Top Genres</h2>
              <div className="space-y-3">
                {profile.topGenres.map((genre) => (
                  <div key={genre.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-navy-900">{genre.name}</span>
                      <span className="text-slate-500">
                        {genre.count} ({genre.percent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-brand transition-all"
                        style={{ width: `${Math.min(Math.max(genre.percent, 0), 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Content Tabs */}
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
              <div className="flex items-center gap-2">
                {(
                  [
                    { key: "reviews", label: "Reviews" },
                    { key: "collection", label: "Collection" },
                    ...(showWishlistTab ? [{ key: "wishlist" as const, label: "Wishlist" }] : []),
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                      activeTab === tab.key
                        ? "bg-navy-950 text-white"
                        : "text-slate-600 hover:bg-gray-100 hover:text-navy-950"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === "reviews" && (
                <select
                  aria-label="Sort reviews"
                  value={reviewSort}
                  onChange={(e) => {
                    setReviewSort(e.target.value as ReviewListParams["sort"]);
                    setReviewPage(1);
                  }}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 outline-none focus:border-brand"
                >
                  <option value="newest">Newest</option>
                  <option value="highest">Highest Rated</option>
                  <option value="lowest">Lowest Rated</option>
                </select>
              )}
            </div>

            {/* Tab 1: Reviews */}
            {activeTab === "reviews" && (
              <div>
                {reviewsQuery.isLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-24 animate-pulse rounded-xl bg-gray-100" />
                    ))}
                  </div>
                ) : reviewsQuery.isError ? (
                  <ErrorState
                    message="Gagal memuat review."
                    onRetry={() => reviewsQuery.refetch()}
                  />
                ) : (reviewsQuery.data?.data.length ?? 0) === 0 ? (
                  <EmptyState title="Belum ada review" />
                ) : (
                  <>
                    <div className="space-y-4">
                      {reviewsQuery.data!.data.map((review) => (
                        <article
                          key={review.id}
                          className="flex gap-4 rounded-xl border border-gray-200 p-4"
                        >
                          {review.album && (
                            <Link
                              to={`/albums/${review.album.id}`}
                              className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100"
                            >
                              <AlbumCover
                                album={review.album}
                                className="h-full w-full object-cover"
                                iconSize={24}
                              />
                            </Link>
                          )}

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0">
                                {review.album ? (
                                  <Link
                                    to={`/albums/${review.album.id}`}
                                    className="block truncate text-sm font-bold text-navy-950 hover:text-brand"
                                  >
                                    {review.album.title}
                                  </Link>
                                ) : (
                                  <p className="text-sm font-bold text-navy-950">Album</p>
                                )}
                                {review.album?.artists?.length ? (
                                  <p className="truncate text-xs text-slate-500">
                                    {review.album.artists.map((a) => a.name).join(", ")}
                                  </p>
                                ) : null}
                              </div>

                              <div className="flex items-center gap-2">
                                {review.visibility === "private" && (
                                  <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                    Private
                                  </span>
                                )}
                                <StarRating value={review.rating} size={15} />
                              </div>
                            </div>

                            {review.body && (
                              <p className="whitespace-pre-line text-sm text-navy-900">
                                {review.body}
                              </p>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>

                    <Pagination
                      page={reviewPage}
                      totalPages={reviewsQuery.data!.meta.totalPages}
                      onPageChange={setReviewPage}
                    />
                  </>
                )}
              </div>
            )}

            {/* Tab 2: Collection */}
            {activeTab === "collection" && (
              <div>
                {collectionQuery.isLoading ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-52 animate-pulse rounded-xl bg-gray-100" />
                    ))}
                  </div>
                ) : isCollectionPrivate ? (
                  <div className="flex flex-col items-center gap-2 py-12 text-center">
                    <Lock size={28} className="text-slate-400" />
                    <p className="font-semibold text-navy-950">This collection is private</p>
                    <p className="text-sm text-slate-500">
                      Pemilik akun menyetel daftar koleksinya sebagai privat.
                    </p>
                  </div>
                ) : collectionQuery.isError ? (
                  <ErrorState
                    message="Gagal memuat koleksi."
                    onRetry={() => collectionQuery.refetch()}
                  />
                ) : (collectionQuery.data?.data.length ?? 0) === 0 ? (
                  <EmptyState title="Koleksi masih kosong" />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                      {collectionQuery.data!.data.map((item) => (
                        <Link
                          key={item.id}
                          to={`/albums/${item.album.id}`}
                          className="group overflow-hidden rounded-xl border border-gray-200 bg-white p-3 transition hover:border-brand"
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-lg bg-gray-100">
                            <AlbumCover
                              album={item.album}
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                          </div>
                          <div className="mt-2.5 space-y-0.5">
                            <p className="truncate text-sm font-semibold text-navy-950 group-hover:text-brand">
                              {item.album.title}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {item.album.artists.map((a) => a.name).join(", ") || "Unknown Artist"}
                            </p>
                            <span className="inline-block rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                              {item.status}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>

                    <Pagination
                      page={collectionPage}
                      totalPages={collectionQuery.data!.meta.totalPages}
                      onPageChange={setCollectionPage}
                    />
                  </>
                )}
              </div>
            )}

            {/* Tab 3: Wishlist (khusus pemilik) */}
            {activeTab === "wishlist" && showWishlistTab && (
              <div>
                {wishlistQuery.isLoading ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-52 animate-pulse rounded-xl bg-gray-100" />
                    ))}
                  </div>
                ) : wishlistQuery.isError ? (
                  <ErrorState
                    message="Gagal memuat wishlist."
                    onRetry={() => wishlistQuery.refetch()}
                  />
                ) : (wishlistQuery.data?.data.length ?? 0) === 0 ? (
                  <EmptyState title="Wishlist masih kosong" />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                      {wishlistQuery.data!.data.map((item) => (
                        <Link
                          key={item.id}
                          to={`/albums/${item.album.id}`}
                          className="group overflow-hidden rounded-xl border border-gray-200 bg-white p-3 transition hover:border-brand"
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-lg bg-gray-100">
                            <AlbumCover
                              album={item.album}
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                          </div>
                          <div className="mt-2.5 space-y-0.5">
                            <p className="truncate text-sm font-semibold text-navy-950 group-hover:text-brand">
                              {item.album.title}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {item.album.artists.map((a) => a.name).join(", ") || "Unknown Artist"}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>

                    <Pagination
                      page={wishlistPage}
                      totalPages={wishlistQuery.data!.meta.totalPages}
                      onPageChange={setWishlistPage}
                    />
                  </>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {/* Modals */}
      <FollowersModal
        open={followModalMode !== null}
        onClose={() => setFollowModalMode(null)}
        username={profile.username}
        mode={followModalMode ?? "followers"}
      />

      {profile.isOwner && (
        <EditProfileDialog
          open={editOpen}
          onClose={() => setEditOpen(false)}
          profile={profile}
          isOwnRoute={isOwnRoute}
        />
      )}
    </div>
  );
}