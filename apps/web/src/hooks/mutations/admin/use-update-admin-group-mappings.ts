import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { updateAdminGroupMappings } from "@/fetchers/admin/update-admin-group-mappings";
import { ADMIN_GROUP_MAPPINGS_QUERY_KEY } from "@/hooks/queries/admin/use-admin-group-mappings";
import { toast } from "@/lib/toast";

function useUpdateAdminGroupMappings() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAdminGroupMappings,
    onSuccess: (mappings) => {
      toast.success(t("settings:adminRoles.groupMappings.toast.saved"));
      queryClient.setQueryData(ADMIN_GROUP_MAPPINGS_QUERY_KEY, mappings);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t("settings:adminRoles.groupMappings.toast.error"),
      );
    },
  });
}

export default useUpdateAdminGroupMappings;
