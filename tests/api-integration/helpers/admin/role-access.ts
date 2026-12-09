import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import db, { schema } from "../../../../apps/api/src/database";

export async function insertWorkspace(name = "Role Access Workspace") {
  const [workspace] = await db
    .insert(schema.workspaceTable)
    .values({
      id: `workspace-${randomUUID()}`,
      createdAt: new Date(),
      name,
      slug: `workspace-${randomUUID()}`,
    })
    .returning();
  if (!workspace) throw new Error("Failed to seed workspace");
  return workspace;
}

export async function insertMembership(
  workspaceId: string,
  userId: string,
  role: string,
  grantedByRole = false,
) {
  await db.insert(schema.workspaceUserTable).values({
    workspaceId,
    userId,
    role,
    grantedByRole,
    joinedAt: new Date(),
  });
}

/** The user's membership in the workspace, or null. */
export async function membershipOf(workspaceId: string, userId: string) {
  const [member] = await db
    .select({
      role: schema.workspaceUserTable.role,
      grantedByRole: schema.workspaceUserTable.grantedByRole,
    })
    .from(schema.workspaceUserTable)
    .where(
      and(
        eq(schema.workspaceUserTable.workspaceId, workspaceId),
        eq(schema.workspaceUserTable.userId, userId),
      ),
    );
  return member ?? null;
}
