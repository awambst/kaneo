import { asc, eq } from "drizzle-orm";
import db from "../../database";
import {
  instanceRoleTable,
  instanceRoleWorkspaceAccessTable,
  workspaceTable,
} from "../../database/schema";
import { ApiError } from "../../errors/api-error";

/** The instance roles whose holders are members of a workspace. */
async function listWorkspaceRoleAccess(workspaceId: string) {
  const [workspace] = await db
    .select({ id: workspaceTable.id })
    .from(workspaceTable)
    .where(eq(workspaceTable.id, workspaceId))
    .limit(1);
  if (!workspace) {
    throw new ApiError(404, {
      code: "WORKSPACE_NOT_FOUND",
      message: "Workspace not found",
    });
  }

  const rows = await db
    .select({
      id: instanceRoleWorkspaceAccessTable.id,
      roleId: instanceRoleTable.id,
      roleName: instanceRoleTable.name,
      workspaceRole: instanceRoleWorkspaceAccessTable.workspaceRole,
      createdAt: instanceRoleWorkspaceAccessTable.createdAt,
    })
    .from(instanceRoleWorkspaceAccessTable)
    .innerJoin(
      instanceRoleTable,
      eq(instanceRoleTable.id, instanceRoleWorkspaceAccessTable.roleId),
    )
    .where(eq(instanceRoleWorkspaceAccessTable.workspaceId, workspaceId))
    .orderBy(asc(instanceRoleTable.name));

  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
}

export default listWorkspaceRoleAccess;
