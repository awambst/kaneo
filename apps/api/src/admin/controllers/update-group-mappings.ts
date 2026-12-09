import { isBuiltInInstanceRole } from "@kaneo/permissions";
import { inArray } from "drizzle-orm";
import db from "../../database";
import {
  instanceRoleTable,
  instanceSettingsTable,
  oidcGroupRoleMappingTable,
} from "../../database/schema";
import { ApiError } from "../../errors/api-error";
import { INSTANCE_SETTINGS_ID } from "../../instance-settings/read-stored-settings";
import { readGroupMappings } from "../../oidc-groups/read-group-mappings";
import { DEFAULT_GROUPS_CLAIM } from "../../oidc-groups/read-groups-claim";
import type { DbOrTx } from "../../project-access/db-or-tx";
import type { AdminAuditRequest } from "../audit/admin-audit-request";
import { recordAdminAction } from "../audit/record-admin-action";

type GroupMappingsInput = {
  claim: string;
  mappings: { group: string; role: string }[];
};

function unknownRole() {
  return new ApiError(400, {
    code: "UNKNOWN_ROLE",
    message: "Map groups to administrator or an existing custom role.",
  });
}

/** Share-locks the custom roles so they can't be deleted before commit. */
async function assertMappableRoles(roles: string[], tx: DbOrTx) {
  if (roles.includes("user")) throw unknownRole();
  const custom = roles.filter((role) => !isBuiltInInstanceRole(role));
  if (custom.length === 0) return;
  const existing = await tx
    .select({ name: instanceRoleTable.name })
    .from(instanceRoleTable)
    .where(inArray(instanceRoleTable.name, custom))
    .for("share");
  if (existing.length !== custom.length) throw unknownRole();
}

const describe = (mapping: { group: string; role: string }) =>
  `${mapping.group} → ${mapping.role}`;

/** Replace the groups claim and every group → instance role mapping. */
async function updateGroupMappings(
  input: GroupMappingsInput,
  audit: AdminAuditRequest,
) {
  const unique = [
    ...new Map(
      input.mappings.map((mapping) => [describe(mapping), mapping]),
    ).values(),
  ];

  return db.transaction(async (tx) => {
    await assertMappableRoles([...new Set(unique.map((m) => m.role))], tx);
    const before = await readGroupMappings(tx);

    const claim = input.claim === DEFAULT_GROUPS_CLAIM ? null : input.claim;
    await tx
      .insert(instanceSettingsTable)
      .values({ id: INSTANCE_SETTINGS_ID, oidcGroupsClaim: claim })
      .onConflictDoUpdate({
        target: instanceSettingsTable.id,
        set: { oidcGroupsClaim: claim },
      });
    await tx.delete(oidcGroupRoleMappingTable);
    if (unique.length > 0) {
      await tx.insert(oidcGroupRoleMappingTable).values(unique);
    }

    const previous = new Set(before.mappings.map(describe));
    const next = new Set(unique.map(describe));
    const added = [...next].filter((entry) => !previous.has(entry));
    const removed = [...previous].filter((entry) => !next.has(entry));
    if (before.claim !== input.claim || added.length || removed.length) {
      await recordAdminAction(
        {
          ...audit,
          action: "role.group_mappings_updated",
          targetType: "role",
          metadata: {
            ...(before.claim !== input.claim
              ? { claim: { from: before.claim, to: input.claim } }
              : {}),
            added,
            removed,
          },
        },
        tx,
      );
    }
    return readGroupMappings(tx);
  });
}

export default updateGroupMappings;
