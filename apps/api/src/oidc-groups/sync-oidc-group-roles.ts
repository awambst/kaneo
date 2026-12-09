import { eq } from "drizzle-orm";
import db from "../database";
import { userTable } from "../database/schema";
import { recordAdminAction } from "../admin/audit/record-admin-action";
import { hasOtherInstanceAdmin } from "../utils/has-other-instance-admin";
import { hasInstanceAdminRole } from "../utils/instance-admin-role";
import { planGroupRoles } from "./plan-group-roles";
import { readGroupMappings } from "./read-group-mappings";
import { readGroupsClaim } from "./read-groups-claim";

/**
 * Give a user the instance roles their OIDC groups map to, and take away
 * mapped roles their groups no longer give. A profile without the groups
 * claim changes nothing, and the last administrator keeps `admin`.
 * Returns whether the stored role changed.
 */
export async function syncOidcGroupRoles(
  userId: string,
  profile: Record<string, unknown>,
) {
  const { claim, mappings } = await readGroupMappings();
  if (mappings.length === 0) return false;
  const groups = readGroupsClaim(profile, claim);
  if (groups === null) return false;

  return db.transaction(async (tx) => {
    // Taken before the row lock, in the same order as the admin routes.
    const otherAdminRemains = await hasOtherInstanceAdmin(tx);
    const [user] = await tx
      .select({ role: userTable.role, email: userTable.email })
      .from(userTable)
      .where(eq(userTable.id, userId))
      .limit(1)
      .for("update");
    if (!user) return false;

    let role = planGroupRoles(user.role, groups, mappings);
    if (
      hasInstanceAdminRole(user.role) &&
      !hasInstanceAdminRole(role) &&
      !otherAdminRemains
    ) {
      role = role === "user" ? "admin" : `${role},admin`;
    }
    if (role === user.role) return false;

    await tx.update(userTable).set({ role }).where(eq(userTable.id, userId));
    await recordAdminAction(
      {
        actorUserId: null,
        action: "user.role_changed",
        targetType: "user",
        targetId: userId,
        targetLabel: user.email,
        metadata: { from: user.role, to: role, source: "oidc_groups" },
      },
      tx,
    );
    return true;
  });
}
