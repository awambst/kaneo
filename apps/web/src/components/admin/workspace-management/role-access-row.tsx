import { XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminWorkspaceRoleAccess } from "@/fetchers/admin/role-access-types";
import { getWorkspaceRoleLabel } from "./get-workspace-role-label";

type Props = {
  grant: AdminWorkspaceRoleAccess;
  canManage: boolean;
  onRemove: () => void;
};

function RoleAccessRow({ grant, canManage, onRemove }: Props) {
  const { t } = useTranslation();

  return (
    <div role="listitem" className="flex items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1 truncate text-sm">
        {t("settings:adminWorkspaces.roleAccess.rowLabel", {
          role: grant.roleName,
        })}
      </span>
      <Badge variant="secondary" className="shrink-0 px-1.5">
        {getWorkspaceRoleLabel(grant.workspaceRole, t)}
      </Badge>
      {canManage ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("settings:adminWorkspaces.roleAccess.remove", {
            role: grant.roleName,
          })}
          onClick={onRemove}
        >
          <XIcon aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}

export default RoleAccessRow;
