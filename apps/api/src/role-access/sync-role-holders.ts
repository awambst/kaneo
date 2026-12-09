import { eq, sql } from "drizzle-orm";
import db, { schema } from "../database";
import type { AdminAuditRequest } from "../admin/audit/admin-audit-request";
import { syncRoleWorkspaceAccess } from "./sync-role-workspace-access";

/** Sync the workspace access of everyone holding a custom instance role. */
export async function syncRoleHolders(
  roleId: string,
  audit: AdminAuditRequest,
) {
  // Read by id now, so a rename since the caller's change is followed.
  const holders = await db
    .select({ id: schema.userTable.id })
    .from(schema.userTable)
    .innerJoin(
      schema.instanceRoleTable,
      sql`${schema.instanceRoleTable.name} = ANY(string_to_array(${schema.userTable.role}, ','))`,
    )
    .where(eq(schema.instanceRoleTable.id, roleId));
  for (const holder of holders) {
    await syncRoleWorkspaceAccess(holder.id, audit);
  }
}
