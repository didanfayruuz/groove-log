import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminApi,
  type AdminUserRole,
  type AdminUsersParams,
  type AdminUserStatus,
} from "./adminApi";

export function useAdminUsers(params: AdminUsersParams) {
  return useQuery({
    queryKey: ["admin", "users", params],
    queryFn: () => adminApi.listUsers(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminUserDetail(userId?: string) {
  return useQuery({
    queryKey: ["admin", "user", userId],
    queryFn: () => adminApi.getUser(userId!),
    enabled: Boolean(userId),
  });
}

export function useChangeUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: AdminUserStatus;
      reason: string;
    }) => adminApi.changeUserStatus(id, { status, reason }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "user", vars.id] });
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "logs"] });
    },
  });
}

export function useChangeUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      role,
      reason,
    }: {
      id: string;
      role: AdminUserRole;
      reason: string;
    }) => adminApi.changeUserRole(id, { role, reason }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "user", vars.id] });
      queryClient.invalidateQueries({ queryKey: ["admin", "logs"] });
    },
  });
}