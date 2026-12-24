import { parseInstanceRoles } from "@kaneo/permissions";

export type GroupRoleMapping = { group: string; role: string };

/**
 * A user's instance roles after a sign-in with `groups`. Mapped roles follow
 * the groups; roles no mapping mentions stay as an administrator set them.
 * Returns the stored comma-separated value.
 */
export function planGroupRoles(
  current: string | null | undefined,
  groups: readonly string[],
  mappings: readonly GroupRoleMapping[],
) {
  const mapped = new Set(mappings.map((mapping) => mapping.role));
  const memberOf = new Set(groups);
  const granted = mappings
    .filter((mapping) => memberOf.has(mapping.group))
    .map((mapping) => mapping.role);

  const roles = [
    ...parseInstanceRoles(current).filter((role) => !mapped.has(role)),
    ...granted,
  ];
  const unique = [...new Set(roles)];
  // `user` grants nothing; it only stands in for "no other role".
  const meaningful = unique.filter((role) => role !== "user");
  return meaningful.length > 0 ? meaningful.join(",") : "user";
}
