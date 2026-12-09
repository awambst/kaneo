import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { GrantAdminWorkspaceRoleAccessRequest } from "./role-access-types";

export async function grantAdminWorkspaceRoleAccess({
  workspaceId,
  roleId,
  workspaceRole,
}: GrantAdminWorkspaceRoleAccessRequest) {
  const response = await client.admin.workspaces[":workspaceId"][
    "role-access"
  ].$post({ param: { workspaceId }, json: { roleId, workspaceRole } });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
