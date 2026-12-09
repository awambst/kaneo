import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { revokeAdminWorkspaceRoleAccess } from "@/fetchers/admin/revoke-admin-workspace-role-access";
import { toast } from "@/lib/toast";
import { syncAdminWorkspaceRoleAccess } from "./sync-admin-workspace-role-access";

function useRevokeAdminWorkspaceRoleAccess() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: revokeAdminWorkspaceRoleAccess,
    onSuccess: (grants, { workspaceId }) => {
      toast.success(t("settings:adminWorkspaces.roleAccess.toast.revoked"));
      syncAdminWorkspaceRoleAccess(queryClient, workspaceId, grants);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t("settings:adminWorkspaces.roleAccess.toast.error"),
      );
    },
  });
}

export default useRevokeAdminWorkspaceRoleAccess;
