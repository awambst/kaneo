import { useQuery } from "@tanstack/react-query";
import { getAdminWorkspaceRoleAccess } from "@/fetchers/admin/get-admin-workspace-role-access";

export type { AdminWorkspaceRoleAccess } from "@/fetchers/admin/role-access-types";

export function adminWorkspaceRoleAccessQueryKey(workspaceId: string) {
  return ["admin", "workspace-role-access", workspaceId] as const;
}

function useAdminWorkspaceRoleAccess(workspaceId: string, enabled = true) {
  return useQuery({
    queryKey: adminWorkspaceRoleAccessQueryKey(workspaceId),
    queryFn: () => getAdminWorkspaceRoleAccess(workspaceId),
    enabled: enabled && workspaceId !== "",
  });
}

export default useAdminWorkspaceRoleAccess;
