import { eq } from "drizzle-orm";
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
import { isAssignableWorkspaceRole } from "../is-assignable-workspace-role";
import listWorkspaceRoleAccess from "./list-workspace-role-access";

/** Make everyone holding a custom instance role a member of a workspace. */
async function grantWorkspaceRoleAccess(
  input: { workspaceId: string; roleId: string; workspaceRole: string },
  audit: AdminAuditRequest,
) {
  const { workspaceId, roleId, workspaceRole } = input;

  await db.transaction(async (tx) => {
    const [workspace] = await tx
      .select({ name: workspaceTable.name })
      .from(workspaceTable)
      .where(eq(workspaceTable.id, workspaceId))
      .limit(1)
      .for("share");
    if (!workspace) {
      throw new ApiError(404, {
        code: "WORKSPACE_NOT_FOUND",
        message: "Workspace not found",
      });
    }
    const [role] = await tx
      .select({ name: instanceRoleTable.name })
      .from(instanceRoleTable)
      .where(eq(instanceRoleTable.id, roleId))
      .limit(1)
      .for("share");
    if (!role) {
      throw new ApiError(404, {
        code: "ROLE_NOT_FOUND",
        message: "Role not found",
      });
    }
    if (!(await isAssignableWorkspaceRole(tx, workspaceId, workspaceRole))) {
      throw new ApiError(400, {
        code: "UNKNOWN_WORKSPACE_ROLE",
        message: "Unknown workspace role. Owner can't be given by a role.",
      });
    }

    const [created] = await tx
      .insert(instanceRoleWorkspaceAccessTable)
      .values({ workspaceId, roleId, workspaceRole })
      .onConflictDoNothing()
      .returning({ id: instanceRoleWorkspaceAccessTable.id });
    if (!created) {
      throw new ApiError(409, {
        code: "ROLE_ACCESS_EXISTS",
        message: "This role already has access to the workspace.",
      });
    }
    await recordAdminAction(
      {
        ...audit,
        action: "workspace.role_access_granted",
        targetType: "workspace",
        targetId: workspaceId,
        targetLabel: workspace.name,
        metadata: { role: role.name, workspaceRole },
      },
      tx,
    );
  });

  await syncRoleHolders(roleId, audit);
  return listWorkspaceRoleAccess(workspaceId);
}

export default grantWorkspaceRoleAccess;
