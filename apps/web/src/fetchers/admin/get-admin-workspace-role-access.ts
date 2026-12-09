import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

export async function getAdminWorkspaceRoleAccess(workspaceId: string) {
  const response = await client.admin.workspaces[":workspaceId"][
    "role-access"
  ].$get({ param: { workspaceId } });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
