import { PlusIcon, UsersRoundIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsEmpty } from "@/components/settings/settings-empty";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AdminGroupMappings } from "@/fetchers/admin/group-mapping-types";
import useUpdateAdminGroupMappings from "@/hooks/mutations/admin/use-update-admin-group-mappings";
import {
  addGroupMappingRow,
  type GroupMappingDraft,
  isGroupClaimValid,
  isGroupMappingDraftChanged,
  toGroupMappingDraft,
  toGroupMappingsRequest,
} from "./group-mapping-draft";
import { GroupMappingRow } from "./group-mapping-row";

type GroupMappingsFormProps = {
  saved: AdminGroupMappings;
  roleOptions: readonly string[];
  defaultRole: string;
};

export function GroupMappingsForm({
  saved,
  roleOptions,
  defaultRole,
}: GroupMappingsFormProps) {
  const { t } = useTranslation();
  // The parent remounts the form whenever the saved mappings change.
  const [draft, setDraft] = useState<GroupMappingDraft>(() =>
    toGroupMappingDraft(saved),
  );
  const update = useUpdateAdminGroupMappings();
  const claimValid = isGroupClaimValid(draft.claim);
  const canSave =
    claimValid && isGroupMappingDraftChanged(draft, saved) && !update.isPending;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canSave) update.mutate(toGroupMappingsRequest(draft));
  };

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
      <Field>
        <FieldLabel htmlFor="admin-groups-claim">
          {t("settings:adminRoles.groupMappings.claim")}
        </FieldLabel>
        <Input
          id="admin-groups-claim"
          autoComplete="off"
          maxLength={200}
          className="sm:max-w-xs"
          aria-invalid={!claimValid}
          value={draft.claim}
          disabled={update.isPending}
          onChange={(event) =>
            setDraft((current) => ({ ...current, claim: event.target.value }))
          }
        />
        <FieldDescription>
          {t("settings:adminRoles.groupMappings.claimHint")}
        </FieldDescription>
      </Field>

      <SettingsCard>
        {draft.rows.length === 0 ? (
          <SettingsEmpty
            icon={<UsersRoundIcon />}
            title={t("settings:adminRoles.groupMappings.empty")}
          />
        ) : (
          <div
            role="list"
            aria-label={t("settings:adminRoles.groupMappings.title")}
            className="divide-y divide-border"
          >
            {draft.rows.map((row) => (
              <GroupMappingRow
                key={row.key}
                row={row}
                roleOptions={roleOptions}
                disabled={update.isPending}
                onChange={(next) =>
                  setDraft((current) => ({
                    ...current,
                    rows: current.rows.map((candidate) =>
                      candidate.key === next.key ? next : candidate,
                    ),
                  }))
                }
                onRemove={() =>
                  setDraft((current) => ({
                    ...current,
                    rows: current.rows.filter(
                      (candidate) => candidate.key !== row.key,
                    ),
                  }))
                }
              />
            ))}
          </div>
        )}
      </SettingsCard>

      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={update.isPending}
          onClick={() =>
            setDraft((current) => addGroupMappingRow(current, defaultRole))
          }
        >
          <PlusIcon aria-hidden="true" />
          {t("settings:adminRoles.groupMappings.add")}
        </Button>
        <Button type="submit" size="sm" disabled={!canSave}>
          {update.isPending
            ? t("settings:adminRoles.groupMappings.saving")
            : t("settings:adminRoles.groupMappings.save")}
        </Button>
      </div>
    </form>
  );
}
