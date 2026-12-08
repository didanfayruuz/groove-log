import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi, type AdminReviewsParams } from "./adminApi";

export function useAdminReviews(params: AdminReviewsParams) {
  return useQuery({
    queryKey: ["admin", "reviews", params],
    queryFn: () => adminApi.listReviews(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminReviewDetail(reviewId?: string) {
  return useQuery({
    queryKey: ["admin", "review", reviewId],
    queryFn: () => adminApi.getReview(reviewId!),
    enabled: Boolean(reviewId),
  });
}

export function useHideReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminApi.hideReview(id, reason),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "review", vars.id] });
      queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "logs"] });
    },
  });
}

export function useRestoreReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminApi.restoreReview(id, reason),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "review", vars.id] });
      queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "logs"] });
    },
  });
}