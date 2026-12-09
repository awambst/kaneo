import { isBuiltInInstanceRole, parseInstanceRoles } from "@kaneo/permissions";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import db, { schema } from "../database";
import type { AdminAuditRequest } from "../admin/audit/admin-audit-request";
import { recordWorkspaceMemberAction } from "../admin/audit/record-workspace-member-action";
import { isAssignableWorkspaceRole } from "../admin/is-assignable-workspace-role";
import { clearMemberProjectAccess } from "../project-access/clear-member-project-access";
import type { DbOrTx } from "../project-access/db-or-tx";
import { isOwnerRole } from "../project-access/is-owner-role";
import { handleMemberAdded } from "../workspace-members/handle-member-added";
import { handleMemberRemoved } from "../workspace-members/handle-member-removed";
import { pickGrantRoles } from "./pick-grant-roles";

const SYSTEM_AUDIT: AdminAuditRequest = {
  actorUserId: null,
  ipAddress: null,
  userAgent: null,
};

type Change = { workspaceId: string; added: boolean };

async function readGrants(tx: DbOrTx, role: string | null) {
  const names = parseInstanceRoles(role).filter(
    (name) => !isBuiltInInstanceRole(name),
  );
  if (names.length === 0) return [];
  return tx
    .select({
      workspaceId: schema.instanceRoleWorkspaceAccessTable.workspaceId,
      workspaceRole: schema.instanceRoleWorkspaceAccessTable.workspaceRole,
      createdAt: schema.instanceRoleWorkspaceAccessTable.createdAt,
    })
    .from(schema.instanceRoleWorkspaceAccessTable)
    .innerJoin(
      schema.instanceRoleTable,
      eq(
        schema.instanceRoleTable.id,
        schema.instanceRoleWorkspaceAccessTable.roleId,
      ),
    )
    .where(inArray(schema.instanceRoleTable.name, names));
}

/**
 * Make a user's role-granted memberships match the workspace access of the
 * instance roles they hold. Members added another way and owners are left
 * alone. Call after the user's role or a role's workspace access changes.
 */
export async function syncRoleWorkspaceAccess(
  userId: string,
  audit: AdminAuditRequest = SYSTEM_AUDIT,
) {
  const result = await db.transaction(async (tx) => {
    // Serializes syncs of one user, such as two sign-ins at once.
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${`role-access:${userId}`}, 0))`,
    );
    const [user] = await tx
      .select({ role: schema.userTable.role })
      .from(schema.userTable)
      .where(eq(schema.userTable.id, userId))
      .limit(1);
    if (!user) return null;

    const desired = pickGrantRoles(await readGrants(tx, user.role));
    const managed = await tx
      .select({ workspaceId: schema.workspaceUserTable.workspaceId })
      .from(schema.workspaceUserTable)
      .where(
        and(
          eq(schema.workspaceUserTable.userId, userId),
          eq(schema.workspaceUserTable.grantedByRole, true),
        ),
      );
    const affected = [
      ...new Set([...desired.keys(), ...managed.map((row) => row.workspaceId)]),
    ];
    if (affected.length === 0) return { role: user.role, changes: [] };

    // Same lock as the admin membership routes, taken in a fixed order.
    const locked = await tx
      .select({ id: schema.workspaceTable.id })
      .from(schema.workspaceTable)
      .where(inArray(schema.workspaceTable.id, affected))
      .orderBy(asc(schema.workspaceTable.id))
      .for("update");
    const existing = new Set(locked.map((workspace) => workspace.id));
    const memberships = await tx
      .select({
        workspaceId: schema.workspaceUserTable.workspaceId,
        role: schema.workspaceUserTable.role,
        grantedByRole: schema.workspaceUserTable.grantedByRole,
      })
      .from(schema.workspaceUserTable)
      .where(
        and(
          eq(schema.workspaceUserTable.userId, userId),
          inArray(schema.workspaceUserTable.workspaceId, affected),
        ),
      );
    const byWorkspace = new Map(
      memberships.map((membership) => [membership.workspaceId, membership]),
    );

    const changes: Change[] = [];
    for (const [workspaceId, role] of desired) {
      if (byWorkspace.has(workspaceId) || !existing.has(workspaceId)) continue;
      // A deleted custom workspace role leaves a grant nobody can receive.
      if (!(await isAssignableWorkspaceRole(tx, workspaceId, role))) continue;
      await clearMemberProjectAccess(workspaceId, userId, tx);
      await tx.insert(schema.workspaceUserTable).values({
        workspaceId,
        userId,
        role,
        joinedAt: new Date(),
        grantedByRole: true,
      });
      await recordWorkspaceMemberAction(tx, audit, {
        action: "workspace.member_added",
        workspaceId,
        userId,
        metadata: { role, source: "instance_role" },
      });
      changes.push({ workspaceId, added: true });
    }

    for (const membership of memberships) {
      if (!membership.grantedByRole) continue;
      if (desired.has(membership.workspaceId)) continue;
      // Never leave a workspace without the owner it was handed to.
      if (isOwnerRole(membership.role)) continue;
      await tx
        .delete(schema.workspaceUserTable)
        .where(
          and(
            eq(schema.workspaceUserTable.workspaceId, membership.workspaceId),
            eq(schema.workspaceUserTable.userId, userId),
          ),
        );
      await recordWorkspaceMemberAction(tx, audit, {
        action: "workspace.member_removed",
        workspaceId: membership.workspaceId,
        userId,
        metadata: { role: membership.role, source: "instance_role" },
      });
      changes.push({ workspaceId: membership.workspaceId, added: false });
    }
    return { role: user.role, changes };
  });

  for (const change of result?.changes ?? []) {
    if (change.added) {
      await handleMemberAdded(change.workspaceId, userId);
    } else {
      await handleMemberRemoved({
        workspaceId: change.workspaceId,
        userId,
        userRole: result?.role,
      });
    }
  }
  return result?.changes ?? [];
}
