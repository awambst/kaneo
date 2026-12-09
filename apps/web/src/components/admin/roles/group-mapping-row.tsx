import { XIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useInstanceRoleLabel } from "@/components/admin/user-management/use-instance-role-label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { GroupMappingDraftRow } from "./group-mapping-draft";

type GroupMappingRowProps = {
  row: GroupMappingDraftRow;
  roleOptions: readonly string[];
  disabled: boolean;
  onChange: (row: GroupMappingDraftRow) => void;
  onRemove: () => void;
};

export function GroupMappingRow({
  row,
  roleOptions,
  disabled,
  onChange,
  onRemove,
}: GroupMappingRowProps) {
  const { t } = useTranslation();
  const roleLabel = useInstanceRoleLabel();
  const label = row.group || t("settings:adminRoles.groupMappings.newGroup");

  return (
    <div role="listitem" className="flex items-center gap-2 px-4 py-2.5">
      <Input
        aria-label={t("settings:adminRoles.groupMappings.groupLabel")}
        placeholder="kaneo-admins"
        autoComplete="off"
        maxLength={200}
        size="sm"
        className="min-w-0 flex-1"
        value={row.group}
        disabled={disabled}
        onChange={(event) => onChange({ ...row, group: event.target.value })}
      />
      <Select
        items={Object.fromEntries(
          roleOptions.map((role) => [role, roleLabel(role)]),
        )}
        value={row.role}
        disabled={disabled}
        onValueChange={(next) => {
          if (typeof next === "string") onChange({ ...row, role: next });
        }}
      >
        <SelectTrigger
          size="sm"
          className="w-40 shrink-0"
          aria-label={t("settings:adminRoles.groupMappings.roleLabel", {
            group: label,
          })}
        >
          <SelectValue>{roleLabel(row.role)}</SelectValue>
        </SelectTrigger>
        <SelectPopup>
          {roleOptions.map((role) => (
            <SelectItem key={role} value={role}>
              {roleLabel(role)}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        aria-label={t("settings:adminRoles.groupMappings.remove", {
          group: label,
        })}
        onClick={onRemove}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
