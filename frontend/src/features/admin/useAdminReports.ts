import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi, type AdminReportsParams } from "./adminApi";

export function useAdminReports(params: AdminReportsParams, enabled = true) {
  return useQuery({
    queryKey: ["admin", "reports", params],
    queryFn: () => adminApi.listReports(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useResolveReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      action,
      note,
    }: {
      id: string;
      action: "hide_review" | "dismiss";
      note: string;
    }) => adminApi.resolveReport(id, { action, note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "review"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "logs"] });
    },
  });
}