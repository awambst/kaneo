import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { RevokeAdminWorkspaceRoleAccessRequest } from "./role-access-types";

export async function revokeAdminWorkspaceRoleAccess({
  workspaceId,
  grantId,
}: RevokeAdminWorkspaceRoleAccessRequest) {
  const response = await client.admin.workspaces[":workspaceId"]["role-access"][
    ":grantId"
  ].$delete({ param: { workspaceId, grantId } });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
