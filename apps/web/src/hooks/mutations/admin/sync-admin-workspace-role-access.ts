import type { QueryClient } from "@tanstack/react-query";
import type { AdminWorkspaceRoleAccess } from "@/fetchers/admin/role-access-types";
import { adminWorkspaceMembersQueryKey } from "@/hooks/queries/admin/use-admin-workspace-members";
import { adminWorkspaceRoleAccessQueryKey } from "@/hooks/queries/admin/use-admin-workspace-role-access";
import { ADMIN_WORKSPACES_QUERY_KEY } from "@/hooks/queries/admin/use-admin-workspaces";

/** Role access adds and removes members, so their lists are refetched. */
export function syncAdminWorkspaceRoleAccess(
  queryClient: QueryClient,
  workspaceId: string,
  grants: AdminWorkspaceRoleAccess[],
) {
  queryClient.setQueryData(
    adminWorkspaceRoleAccessQueryKey(workspaceId),
    grants,
  );
  for (const queryKey of [
    adminWorkspaceMembersQueryKey(workspaceId),
    ADMIN_WORKSPACES_QUERY_KEY,
    ["workspace-users", workspaceId],
    ["workspace", "full", workspaceId],
  ]) {
    queryClient.invalidateQueries({ queryKey });
  }
}
