import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { grantAdminWorkspaceRoleAccess } from "@/fetchers/admin/grant-admin-workspace-role-access";
import { toast } from "@/lib/toast";
import { syncAdminWorkspaceRoleAccess } from "./sync-admin-workspace-role-access";

function useGrantAdminWorkspaceRoleAccess() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: grantAdminWorkspaceRoleAccess,
    onSuccess: (grants, { workspaceId }) => {
      toast.success(t("settings:adminWorkspaces.roleAccess.toast.granted"));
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

export default useGrantAdminWorkspaceRoleAccess;
