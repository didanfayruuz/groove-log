import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  ChevronDown,
  Heart,
  Lock,
  LogOut,
  MapPin,
  Pencil,
  UserCheck,
  UserPlus,
} from "lucide-react";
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

function formatRelativeDate(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ${diffDay === 1 ? "day" : "days"} ago`;
  const diffWeek = Math.floor(diffDay / 7);
  if (diffWeek < 5) return `${diffWeek} ${diffWeek === 1 ? "week" : "weeks"} ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ProfilePage() {
  const { username: routeUsername } = useParams<{ username?: string }>();
  const { user: currentUser, isLoading: authLoading, logout } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isOwnRoute = !routeUsername;
  const targetUsername = routeUsername ?? currentUser?.username;

  const [activeTab, setActiveTab] = useState<ProfileTab>("reviews");
  const [reviewSort, setReviewSort] = useState<ReviewListParams["sort"]>("newest");
  const [reviewPage, setReviewPage] = useState(1);
  const [collectionPage, setCollectionPage] = useState(1);
  const [wishlistPage, setWishlistPage] = useState(1);
  const [followModalMode, setFollowModalMode] = useState<
    "followers" | "following" | null
  >(null);
  const [editOpen, setEditOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
    queryKey: [
      "profile-reviews",
      profile?.username,
      isOwnRoute,
      reviewSort,
      reviewPage,
    ],
    queryFn: () =>
      isOwnRoute
        ? reviewsApi.myReviews({ sort: reviewSort, page: reviewPage, limit: 10 })
        : reviewsApi.byUser(profile!.username, {
            sort: reviewSort,
            page: reviewPage,
            limit: 10,
          }),
    enabled: canViewContent && activeTab === "reviews",
  });

  const collectionHiddenForViewer = Boolean(
    profile &&
      !profile.isOwner &&
      (profile.collectionVisibility === "private" ||
        (profile.access === "full" && profile.stats?.collection === null))
  );

  const collectionQuery = useQuery({
    queryKey: ["profile-collection", profile?.username, collectionPage],
    queryFn: () =>
      profileApi.getUserCollection(profile!.username, {
        page: collectionPage,
        limit: 12,
      }),
    enabled:
      canViewContent &&
      activeTab === "collection" &&
      !collectionHiddenForViewer,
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
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update follow status."
      );
    },
  });

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      queryClient.clear();
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to log out.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (isOwnRoute && !authLoading && !currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (authLoading || profileLoading) {
    return (
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-2xl border border-gray-200 bg-white" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-2xl border border-gray-200 bg-white lg:col-span-8" />
          <div className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-white lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (profileError || !profile) {
    const message =
      profileErrObj instanceof ApiError && profileErrObj.status === 404
        ? "User not found."
        : "Failed to load user profile.";
    return <ErrorState message={message} onRetry={() => refetchProfile()} />;
  }

  const followersCount = profile.followerCount ?? profile.stats?.followers ?? 0;
  const followingCount = profile.followingCount ?? profile.stats?.following ?? 0;

  const profileVisibility =
    "profileVisibility" in profile && typeof profile.profileVisibility === "string"
      ? profile.profileVisibility
      : profile.access === "restricted"
        ? "private"
        : "public";

  const isCollectionPrivate =
    collectionHiddenForViewer ||
    (collectionQuery.error instanceof ApiError &&
      (collectionQuery.error.status === 403 ||
        collectionQuery.error.code === "COLLECTION_PRIVATE"));

  return (
    <div className="space-y-8 pb-6">
      {/* Header Profile Card */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative w-fit shrink-0">
              <UserAvatar
                username={profile.username}
                displayName={profile.displayName}
                avatarUrl={profile.avatarUrl}
                size="lg"
              />
              {profile.isOwner && (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  aria-label="Change profile photo"
                  title="Change profile photo"
                  className="absolute -bottom-0.5 -right-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white text-slate-600 shadow-xs transition hover:border-brand hover:text-brand"
                >
                  <Camera size={13} />
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-navy-950">
                  {profile.displayName?.trim() || profile.username}
                </h1>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
                  {profileVisibility}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
                <span className="font-medium text-slate-600">@{profile.username}</span>
                <span aria-hidden="true">·</span>
                <span>Member since {formatJoinDate(profile.joinedAt)}</span>
                {profile.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} />
                      {profile.location}
                    </span>
                  </>
                )}
              </div>

              {profile.bio && (
                <p className="max-w-xl pt-1 text-sm leading-relaxed text-slate-700">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {profile.isOwner ? (
              <>
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
                >
                  <Pencil size={15} />
                  Edit Profile
                </button>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 transition hover:bg-gray-50 disabled:opacity-60"
                >
                  <LogOut size={15} />
                  {isLoggingOut ? "Logging out..." : "Log Out"}
                </button>
              </>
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

        {/* Statistik */}
        {canViewContent && profile.stats && (
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-gray-100 pt-5 sm:flex sm:flex-wrap sm:gap-10">
            <div>
              <p className="text-lg font-bold text-navy-950">{profile.stats.reviews}</p>
              <p className="text-xs text-slate-500">Reviews</p>
            </div>

            {profile.stats.collection !== null && (
              <div>
                <p className="text-lg font-bold text-navy-950">
                  {profile.stats.collection}
                </p>
                <p className="text-xs text-slate-500">Collection</p>
              </div>
            )}

            {profile.isOwner && profile.stats.wishlist !== null && (
              <div>
                <p className="text-lg font-bold text-navy-950">
                  {profile.stats.wishlist}
                </p>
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
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-slate-500">
            <Lock size={22} />
          </div>
          <h2 className="text-lg font-bold text-navy-950">This profile is private</h2>
          <p className="max-w-md text-sm text-slate-500">
            This user has hidden their reviews, collection, and profile statistics.
          </p>
        </section>
      ) : (
        /* Layout 2 Kolom: Kiri (Tabs & Konten), Kanan (Top Genres) */
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Tabs & Daftar Konten */}
          <div className="space-y-5 lg:col-span-8">
            {/* Tinggi baris tab dikunci (min-h-[46px] items-end) agar tidak naik-turun saat pindah tab */}
            <div className="flex min-h-11.5 flex-wrap items-end justify-between gap-3 border-b border-gray-200">
              <div className="flex items-center gap-7">
                {(
                  [
                    { key: "reviews", label: "Reviews" },
                    { key: "collection", label: "Collection" },
                    ...(showWishlistTab
                      ? [{ key: "wishlist" as const, label: "Wishlist" }]
                      : []),
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`-mb-px border-b-2 pb-3.5 text-sm font-semibold transition ${
                      activeTab === tab.key
                        ? "border-brand text-navy-950"
                        : "border-transparent text-slate-500 hover:text-navy-950"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div
                aria-hidden={activeTab !== "reviews"}
                className={`flex items-center gap-2 pb-2 ${
                  activeTab !== "reviews" ? "invisible pointer-events-none" : ""
                }`}
              >
                <label
                  htmlFor="profile-review-sort"
                  className="text-xs font-medium text-slate-500"
                >
                  Sort:
                </label>
                <div className="relative">
                  <select
                    id="profile-review-sort"
                    aria-label="Sort reviews"
                    tabIndex={activeTab === "reviews" ? 0 : -1}
                    value={reviewSort}
                    onChange={(e) => {
                      setReviewSort(e.target.value as ReviewListParams["sort"]);
                      setReviewPage(1);
                    }}
                    className="h-9 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-xs font-medium text-navy-900 shadow-xs outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
                  >
                    <option value="newest">Recent First</option>
                    <option value="highest">Highest Rated</option>
                    <option value="lowest">Lowest Rated</option>
                  </select>
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* Tab 1: Reviews */}
            {activeTab === "reviews" && (
              <div>
                {reviewsQuery.isLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-36 animate-pulse rounded-2xl border border-gray-200 bg-white"
                      />
                    ))}
                  </div>
                ) : reviewsQuery.isError ? (
                  <div className="rounded-2xl border border-gray-200 bg-white p-6">
                    <ErrorState
                      message="Failed to load reviews."
                      onRetry={() => reviewsQuery.refetch()}
                    />
                  </div>
                ) : (reviewsQuery.data?.data.length ?? 0) === 0 ? (
                  <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
                    <EmptyState
                      title="No reviews yet"
                      description={
                        profile.isOwner
                          ? "Explore the catalog and share your first album review."
                          : "This user hasn't posted any public reviews yet."
                      }
                    />
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      {reviewsQuery.data!.data.map((review) => {
                        const createdAt =
                          "createdAt" in review && typeof review.createdAt === "string"
                            ? formatRelativeDate(review.createdAt)
                            : null;
                        const likeCount =
                          "likeCount" in review && typeof review.likeCount === "number"
                            ? review.likeCount
                            : null;

                        return (
                          <article
                            key={review.id}
                            className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:flex-row"
                          >
                            {review.album && (
                              <Link
                                to={`/albums/${review.album.id}`}
                                className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:h-32 sm:w-32"
                              >
                                <AlbumCover
                                  album={review.album}
                                  className="h-full w-full object-cover transition hover:scale-105"
                                  iconSize={28}
                                />
                              </Link>
                            )}

                            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    {review.album ? (
                                      <Link
                                        to={`/albums/${review.album.id}`}
                                        className="block truncate text-base font-bold text-navy-950 hover:text-brand"
                                      >
                                        {review.album.title}
                                      </Link>
                                    ) : (
                                      <p className="text-base font-bold text-navy-950">
                                        Album
                                      </p>
                                    )}
                                    {review.album?.artists?.length ? (
                                      <p className="truncate text-sm text-slate-500">
                                        {review.album.artists
                                          .map((a) => a.name)
                                          .join(", ")}
                                        {"releaseYear" in review.album &&
                                        review.album.releaseYear
                                          ? ` · ${review.album.releaseYear}`
                                          : ""}
                                      </p>
                                    ) : null}
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {review.visibility === "private" && (
                                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                                        Private
                                      </span>
                                    )}
                                    <StarRating value={review.rating} size={16} />
                                  </div>
                                </div>

                                {review.body ? (
                                  <p className="whitespace-pre-line text-sm leading-relaxed text-navy-900">
                                    {review.body}
                                  </p>
                                ) : (
                                  <p className="text-sm italic text-slate-400">
                                    Rated without written review.
                                  </p>
                                )}
                              </div>

                              {(createdAt || likeCount !== null) && (
                                <div className="flex items-center justify-between border-t border-gray-100 pt-2.5 text-xs text-slate-500">
                                  <span>{createdAt ?? ""}</span>
                                  {likeCount !== null && (
                                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                                      <Heart size={13} />
                                      {likeCount} {likeCount === 1 ? "Like" : "Likes"}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    <div className="mt-6">
                      <Pagination
                        page={reviewPage}
                        totalPages={reviewsQuery.data!.meta.totalPages}
                        onPageChange={setReviewPage}
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Tab 2: Collection */}
            {activeTab === "collection" && (
              <div>
                {collectionQuery.isLoading ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-white"
                      />
                    ))}
                  </div>
                ) : isCollectionPrivate ? (
                  <div className="flex flex-col items-center gap-2 rounded-2xl border border-gray-200 bg-white py-14 text-center shadow-xs">
                    <Lock size={28} className="text-slate-400" />
                    <p className="font-semibold text-navy-950">
                      This collection is private
                    </p>
                    <p className="text-sm text-slate-500">
                      The account owner has set their collection to private.
                    </p>
                  </div>
                ) : collectionQuery.isError ? (
                  <div className="rounded-2xl border border-gray-200 bg-white p-6">
                    <ErrorState
                      message="Failed to load collection."
                      onRetry={() => collectionQuery.refetch()}
                    />
                  </div>
                ) : (collectionQuery.data?.data.length ?? 0) === 0 ? (
                  <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
                    <EmptyState
                      title="Collection is empty"
                      description={
                        profile.isOwner
                          ? "Start adding albums you own or have listened to."
                          : "No albums in this collection yet."
                      }
                    />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {collectionQuery.data!.data.map((item) => (
                        <Link
                          key={item.id}
                          to={`/albums/${item.album.id}`}
                          className="group overflow-hidden rounded-2xl border border-gray-200 bg-white p-3 shadow-xs transition hover:border-brand"
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-xl bg-gray-100">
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
                              {item.album.artists.map((a) => a.name).join(", ") ||
                                "Unknown Artist"}
                            </p>
                            <span className="inline-block rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                              {item.status}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>

                    <div className="mt-6">
                      <Pagination
                        page={collectionPage}
                        totalPages={collectionQuery.data!.meta.totalPages}
                        onPageChange={setCollectionPage}
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Tab 3: Wishlist */}
            {activeTab === "wishlist" && showWishlistTab && (
              <div>
                {wishlistQuery.isLoading ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-white"
                      />
                    ))}
                  </div>
                ) : wishlistQuery.isError ? (
                  <div className="rounded-2xl border border-gray-200 bg-white p-6">
                    <ErrorState
                      message="Failed to load wishlist."
                      onRetry={() => wishlistQuery.refetch()}
                    />
                  </div>
                ) : (wishlistQuery.data?.data.length ?? 0) === 0 ? (
                  <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
                    <EmptyState
                      title="Wishlist is empty"
                      description="Save albums you want to pick up or listen to later."
                    />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {wishlistQuery.data!.data.map((item) => (
                        <Link
                          key={item.id}
                          to={`/albums/${item.album.id}`}
                          className="group overflow-hidden rounded-2xl border border-gray-200 bg-white p-3 shadow-xs transition hover:border-brand"
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-xl bg-gray-100">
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
                              {item.album.artists.map((a) => a.name).join(", ") ||
                                "Unknown Artist"}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>

                    <div className="mt-6">
                      <Pagination
                        page={wishlistPage}
                        totalPages={wishlistQuery.data!.meta.totalPages}
                        onPageChange={setWishlistPage}
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Kolom Kanan: Sidebar Top Genres (diam di tempat, tidak sticky saat scroll) */}
          <aside className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs lg:col-span-4">
            <h2 className="mb-4 text-base font-bold text-navy-950">Top Genres</h2>
            {profile.topGenres && profile.topGenres.length > 0 ? (
              <ul className="space-y-3.5 text-sm">
                {profile.topGenres.map((genre) => (
                  <li
                    key={genre.name}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="truncate capitalize font-medium text-navy-900">
                      {genre.name}
                    </span>
                    <span className="shrink-0 font-semibold text-navy-950">
                      {genre.percent}%
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">
                Add albums or write reviews to see top genres here.
              </p>
            )}
          </aside>
        </div>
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