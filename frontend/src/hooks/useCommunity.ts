import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, communityApi } from "@/services/api";
import type {
  CommunityFeedResponse,
  CommunityFeedTab,
  CommunityFeedTypeFilter,
  TopCuratorItem,
} from "@/types/api";

export function useCommunityFeed(
  tab: CommunityFeedTab,
  type: CommunityFeedTypeFilter,
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: ["community-feed", tab, type],
    queryFn: ({ pageParam }) =>
      communityApi.feed({
        tab,
        type,
        limit: 15,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasMore ? (lastPage.meta.nextCursor ?? undefined) : undefined,
    staleTime: 30_000,
    enabled,
  });
}

export function useTopCurators() {
  return useQuery({
    queryKey: ["top-curators"],
    queryFn: () => communityApi.topCurators(6),
    staleTime: 60_000,
  });
}

export function useFollowUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      username,
      isFollowing,
    }: {
      username: string;
      isFollowing: boolean;
    }) => {
      return isFollowing
        ? communityApi.unfollow(username)
        : communityApi.follow(username);
    },
    onMutate: async ({ username, isFollowing }) => {
      await queryClient.cancelQueries({ queryKey: ["top-curators"] });
      const prevCurators = queryClient.getQueryData<TopCuratorItem[]>([
        "top-curators",
      ]);

      if (prevCurators) {
        queryClient.setQueryData<TopCuratorItem[]>(
          ["top-curators"],
          prevCurators.map((c) =>
            c.username === username
              ? {
                  ...c,
                  isFollowing: !isFollowing,
                  stats: {
                    ...c.stats,
                    followerCount: Math.max(
                      0,
                      c.stats.followerCount + (isFollowing ? -1 : 1)
                    ),
                  },
                }
              : c
          )
        );
      }

      return { prevCurators };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prevCurators) {
        queryClient.setQueryData(["top-curators"], ctx.prevCurators);
      }
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update follow status."
      );
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["top-curators"] });
      void queryClient.invalidateQueries({
        queryKey: ["community-feed", "following"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["profile", vars.username],
      });
    },
  });
}

export function useToggleFeedReviewLike() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviewId,
      likedByMe,
    }: {
      reviewId: string;
      likedByMe: boolean;
      albumId?: string;
    }) => {
      return likedByMe
        ? communityApi.unlikeReview(reviewId)
        : communityApi.likeReview(reviewId);
    },
    onMutate: async ({ reviewId, likedByMe }) => {
      await queryClient.cancelQueries({ queryKey: ["community-feed"] });
      const snapshots = queryClient.getQueriesData<
        InfiniteData<CommunityFeedResponse>
      >({ queryKey: ["community-feed"] });

      snapshots.forEach(([key, old]) => {
        if (!old) return;
        queryClient.setQueryData<InfiniteData<CommunityFeedResponse>>(key, {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: page.data.map((item) =>
              item.type === "review" && item.review.id === reviewId
                ? {
                    ...item,
                    review: {
                      ...item.review,
                      likedByMe: !likedByMe,
                      likeCount: Math.max(
                        0,
                        item.review.likeCount + (likedByMe ? -1 : 1)
                      ),
                    },
                  }
                : item
            ),
          })),
        });
      });

      return { snapshots };
    },
    onError: (err, _vars, ctx) => {
      ctx?.snapshots.forEach(([key, old]) => {
        queryClient.setQueryData(key, old);
      });
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update like."
      );
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["community-feed"] });
      if (vars.albumId) {
        void queryClient.invalidateQueries({
          queryKey: ["album-reviews", vars.albumId],
        });
      }
    },
  });
}