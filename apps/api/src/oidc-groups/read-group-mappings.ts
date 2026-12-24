import { asc, eq } from "drizzle-orm";
import db from "../database";
import {
  instanceSettingsTable,
  oidcGroupRoleMappingTable,
} from "../database/schema";
import { INSTANCE_SETTINGS_ID } from "../instance-settings/read-stored-settings";
import type { DbOrTx } from "../project-access/db-or-tx";
import { DEFAULT_GROUPS_CLAIM } from "./read-groups-claim";

/** The groups claim and the group → instance role mappings, by group. */
export async function readGroupMappings(database: DbOrTx = db) {
  const [settings] = await database
    .select({ claim: instanceSettingsTable.oidcGroupsClaim })
    .from(instanceSettingsTable)
    .where(eq(instanceSettingsTable.id, INSTANCE_SETTINGS_ID))
    .limit(1);
  const mappings = await database
    .select({
      group: oidcGroupRoleMappingTable.group,
      role: oidcGroupRoleMappingTable.role,
    })
    .from(oidcGroupRoleMappingTable)
    .orderBy(
      asc(oidcGroupRoleMappingTable.group),
      asc(oidcGroupRoleMappingTable.role),
    );
  return { claim: settings?.claim ?? DEFAULT_GROUPS_CLAIM, mappings };
}
