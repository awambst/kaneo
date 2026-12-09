import { and, eq } from "drizzle-orm";
import db from "../../database";
import {
  instanceRoleTable,
  instanceRoleWorkspaceAccessTable,
  workspaceTable,
} from "../../database/schema";
import { ApiError } from "../../errors/api-error";
import { syncRoleHolders } from "../../role-access/sync-role-holders";
import type { AdminAuditRequest } from "../audit/admin-audit-request";
import { recordAdminAction } from "../audit/record-admin-action";
import listWorkspaceRoleAccess from "./list-workspace-role-access";

/** Stop a role's access; members it added who lack other access are removed. */
async function revokeWorkspaceRoleAccess(
  input: { workspaceId: string; grantId: string },
  audit: AdminAuditRequest,
) {
  const { workspaceId, grantId } = input;

  const roleId = await db.transaction(async (tx) => {
    const [removed] = await tx
      .delete(instanceRoleWorkspaceAccessTable)
      .where(
        and(
          eq(instanceRoleWorkspaceAccessTable.id, grantId),
          eq(instanceRoleWorkspaceAccessTable.workspaceId, workspaceId),
        ),
      )
      .returning({
        roleId: instanceRoleWorkspaceAccessTable.roleId,
        workspaceRole: instanceRoleWorkspaceAccessTable.workspaceRole,
      });
    if (!removed) {
      throw new ApiError(404, {
        code: "ROLE_ACCESS_NOT_FOUND",
        message: "Role access not found",
      });
    }
    const [names] = await tx
      .select({
        workspaceName: workspaceTable.name,
        roleName: instanceRoleTable.name,
      })
      .from(workspaceTable)
      .leftJoin(instanceRoleTable, eq(instanceRoleTable.id, removed.roleId))
      .where(eq(workspaceTable.id, workspaceId))
      .limit(1);
    await recordAdminAction(
      {
        ...audit,
        action: "workspace.role_access_revoked",
        targetType: "workspace",
        targetId: workspaceId,
        targetLabel: names?.workspaceName ?? null,
        metadata: {
          role: names?.roleName ?? null,
          workspaceRole: removed.workspaceRole,
        },
      },
      tx,
    );
    return removed.roleId;
  });

  await syncRoleHolders(roleId, audit);
  return listWorkspaceRoleAccess(workspaceId);
}

export default revokeWorkspaceRoleAccess;
