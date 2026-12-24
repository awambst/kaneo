import type { getAdminWorkspaceRoleAccess } from "./get-admin-workspace-role-access";

export type AdminWorkspaceRoleAccess = Awaited<
  ReturnType<typeof getAdminWorkspaceRoleAccess>
>[number];

export type GrantAdminWorkspaceRoleAccessRequest = {
  workspaceId: string;
  roleId: string;
  workspaceRole: string;
};

export type RevokeAdminWorkspaceRoleAccessRequest = {
  workspaceId: string;
  grantId: string;
};
