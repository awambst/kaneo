import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

export async function getAdminGroupMappings() {
  const response = await client.admin["group-mappings"].$get();

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}
