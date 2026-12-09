export const DEFAULT_GROUPS_CLAIM = "groups";

/**
 * The groups in an OIDC profile. `claim` may be a dotted path such as
 * `realm_access.roles`. Returns null when the claim is missing, so a provider
 * that omits it doesn't strip everyone's mapped roles.
 */
export function readGroupsClaim(
  profile: Record<string, unknown>,
  claim: string,
): string[] | null {
  let value: unknown = profile;
  for (const key of claim.split(".")) {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      return null;
    }
    if (!Object.hasOwn(value, key)) return null;
    value = (value as Record<string, unknown>)[key];
  }
  if (typeof value === "string") return [value];
  if (!Array.isArray(value)) return null;
  return value.filter((group): group is string => typeof group === "string");
}
