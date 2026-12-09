import { ShieldPlusIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DirectoryErrorRow } from "@/components/admin/directory/directory-error-row";
import { DirectorySkeletonRows } from "@/components/admin/directory/directory-skeleton-rows";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { SettingsCard } from "@/components/settings/settings-card";
import { Button } from "@/components/ui/button";
import type { AdminWorkspaceRoleAccess } from "@/fetchers/admin/role-access-types";
import useRevokeAdminWorkspaceRoleAccess from "@/hooks/mutations/admin/use-revoke-admin-workspace-role-access";
import useAdminAccess from "@/hooks/queries/admin/use-admin-access";
import useAdminRoles from "@/hooks/queries/admin/use-admin-roles";
import useAdminWorkspaceRoleAccess from "@/hooks/queries/admin/use-admin-workspace-role-access";
import AddRoleAccessDialog from "./add-role-access-dialog";
import RoleAccessRow from "./role-access-row";

type Props = {
  workspace: { id: string; name: string } | null;
  open: boolean;
  workspaceRoleOptions: readonly string[];
};

/** Instance roles whose holders are members of the workspace. */
function WorkspaceRoleAccessSection({
  workspace,
  open,
  workspaceRoleOptions,
}: Props) {
  const { t } = useTranslation();
  const workspaceId = workspace?.id ?? "";
  const { can } = useAdminAccess();
  // Picking a role reads the instance role list, which needs `users:read`.
  const canManage = can("workspaces:manage") && can("users:read");
  const {
    data: grants,
    isLoading,
    isError,
    refetch,
  } = useAdminWorkspaceRoleAccess(workspaceId, open);
  const { data: roles } = useAdminRoles({ enabled: open && canManage });
  const revoke = useRevokeAdminWorkspaceRoleAccess();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [removing, setRemoving] = useState<AdminWorkspaceRoleAccess | null>(
    null,
  );

  const granted = new Set(grants?.map((grant) => grant.roleId));
  const available = (roles ?? []).filter((role) => !granted.has(role.id));

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await revoke.mutateAsync({ workspaceId, grantId: removing.id });
      setRemoving(null);
    } catch {
      return;
    }
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-medium">
            {t("settings:adminWorkspaces.roleAccess.title")}
          </h3>
          <p className="text-xs text-muted-foreground">
            {t("settings:adminWorkspaces.roleAccess.description")}
          </p>
        </div>
        {canManage ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={!grants || available.length === 0}
            onClick={() => setIsAddOpen(true)}
          >
            <ShieldPlusIcon aria-hidden="true" />
            {t("settings:adminWorkspaces.roleAccess.add")}
          </Button>
        ) : null}
      </div>

      <SettingsCard>
        {isLoading ? (
          <DirectorySkeletonRows rows={1} />
        ) : isError ? (
          <DirectoryErrorRow
            message={t("settings:adminWorkspaces.roleAccess.loadError")}
            retryLabel={t("settings:adminWorkspaces.retry")}
            onRetry={() => refetch()}
          />
        ) : grants?.length ? (
          <div
            role="list"
            aria-label={t("settings:adminWorkspaces.roleAccess.title")}
            className="divide-y divide-border"
          >
            {grants.map((grant) => (
              <RoleAccessRow
                key={grant.id}
                grant={grant}
                canManage={canManage}
                onRemove={() => setRemoving(grant)}
              />
            ))}
          </div>
        ) : (
          <p className="px-4 py-3 text-xs text-muted-foreground">
            {t("settings:adminWorkspaces.roleAccess.empty")}
          </p>
        )}
      </SettingsCard>

      <AddRoleAccessDialog
        workspace={workspace}
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        instanceRoles={available}
        workspaceRoleOptions={workspaceRoleOptions}
      />

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(next) => {
          if (!next && !revoke.isPending) setRemoving(null);
        }}
        title={t("settings:adminWorkspaces.roleAccess.removeTitle", {
          role: removing?.roleName ?? "",
        })}
        description={t("settings:adminWorkspaces.roleAccess.removeDescription")}
        confirmLabel={t("settings:adminWorkspaces.roleAccess.removeConfirm")}
        pending={revoke.isPending}
        onConfirm={confirmRemove}
      />
    </section>
  );
}

export default WorkspaceRoleAccessSection;
