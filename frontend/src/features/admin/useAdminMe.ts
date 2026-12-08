import { useQuery } from "@tanstack/react-query";
import { adminApi } from "./adminApi";

export function useAdminMe() {
  return useQuery({
    queryKey: ["admin", "me"],
    queryFn: adminApi.me,
    retry: false,
    staleTime: 2 * 60 * 1000,
  });
}

export function useAdminPermissions() {
  const { data } = useAdminMe();
  return {
    user: data?.user ?? null,
    permissions: data?.permissions ?? {
      canViewStats: false,
      canViewEmails: false,
      canBanUsers: false,
      canChangeRoles: false,
      canHideReviews: false,
      canManageReports: false,
      canManageCatalog: false,
      canViewLogs: false,
    },
  };
}