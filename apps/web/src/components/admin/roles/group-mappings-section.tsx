import { useTranslation } from "react-i18next";
import { DirectoryErrorRow } from "@/components/admin/directory/directory-error-row";
import { DirectorySkeletonRows } from "@/components/admin/directory/directory-skeleton-rows";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsNote } from "@/components/settings/settings-note";
import { SettingsSection } from "@/components/settings/settings-section";
import useAdminGroupMappings from "@/hooks/queries/admin/use-admin-group-mappings";
import useAdminRoles from "@/hooks/queries/admin/use-admin-roles";
import { GroupMappingsForm } from "./group-mappings-form";

/** OIDC groups that give instance roles at sign-in. */
export function GroupMappingsSection() {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useAdminGroupMappings();
  const { data: roles } = useAdminRoles();
  const customRoles = (roles ?? []).map((role) => role.name);
  const roleOptions = ["admin", ...customRoles];

  return (
    <SettingsSection
      title={t("settings:adminRoles.groupMappings.title")}
      description={t("settings:adminRoles.groupMappings.description")}
    >
      {isError ? (
        <SettingsCard>
          <DirectoryErrorRow
            message={t("settings:adminRoles.groupMappings.loadError")}
            retryLabel={t("settings:adminUsers.retry")}
            onRetry={() => refetch()}
          />
        </SettingsCard>
      ) : isLoading || !data ? (
        <SettingsCard>
          <DirectorySkeletonRows rows={2} />
        </SettingsCard>
      ) : (
        <GroupMappingsForm
          key={JSON.stringify(data)}
          saved={data}
          roleOptions={roleOptions}
          // A new row shouldn't start out granting administrator.
          defaultRole={customRoles[0] ?? "admin"}
        />
      )}
      <SettingsNote>
        {t("settings:adminRoles.groupMappings.scopeNote")}
      </SettingsNote>
    </SettingsSection>
  );
}
