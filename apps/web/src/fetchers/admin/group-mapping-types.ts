import type { getAdminGroupMappings } from "./get-admin-group-mappings";

export type AdminGroupMappings = Awaited<
  ReturnType<typeof getAdminGroupMappings>
>;

export type AdminGroupMapping = AdminGroupMappings["mappings"][number];
