import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";
import type { AdminGroupMappings } from "./group-mapping-types";

export async function updateAdminGroupMappings(json: AdminGroupMappings) {
  const response = await client.admin["group-mappings"].$put({ json });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
