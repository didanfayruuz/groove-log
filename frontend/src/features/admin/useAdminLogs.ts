import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminApi, type AdminLogsParams } from "./adminApi";

export function useAdminLogs(params: AdminLogsParams) {
  return useQuery({
    queryKey: ["admin", "logs", params],
    queryFn: () => adminApi.listLogs(params),
    placeholderData: keepPreviousData,
  });
}