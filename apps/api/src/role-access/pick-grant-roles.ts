export type WorkspaceGrant = {
  workspaceId: string;
  workspaceRole: string;
  createdAt: Date;
};

const PRECEDENCE = ["admin", "member", "viewer"];

function rank(role: string) {
  const index = PRECEDENCE.indexOf(role);
  return index === -1 ? PRECEDENCE.length : index;
}

/**
 * The workspace role each granted workspace gives. When several of a user's
 * roles reach one workspace, the strongest built-in role wins, then the
 * earliest grant.
 */
export function pickGrantRoles(grants: readonly WorkspaceGrant[]) {
  const ordered = [...grants].sort(
    (a, b) =>
      rank(a.workspaceRole) - rank(b.workspaceRole) ||
      a.createdAt.getTime() - b.createdAt.getTime(),
  );
  const roles = new Map<string, string>();
  for (const grant of ordered) {
    if (!roles.has(grant.workspaceId)) {
      roles.set(grant.workspaceId, grant.workspaceRole);
    }
  }
  return roles;
}
