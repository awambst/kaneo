import { useQuery } from "@tanstack/react-query";
import { getAdminGroupMappings } from "@/fetchers/admin/get-admin-group-mappings";

export const ADMIN_GROUP_MAPPINGS_QUERY_KEY = [
  "admin",
  "group-mappings",
] as const;

function useAdminGroupMappings({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ADMIN_GROUP_MAPPINGS_QUERY_KEY,
    queryFn: getAdminGroupMappings,
    enabled,
  });
}

export default useAdminGroupMappings;
