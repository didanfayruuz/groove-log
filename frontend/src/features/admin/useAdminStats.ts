import { useQuery } from "@tanstack/react-query";
import { adminApi } from "./adminApi";

export function useAdminStats() {
  return useQuery({
    queryKey: ["admin", "stats"],
    queryFn: adminApi.stats,
  });
}