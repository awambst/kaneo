import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AdminRole } from "@/fetchers/admin/role-types";
import useGrantAdminWorkspaceRoleAccess from "@/hooks/mutations/admin/use-grant-admin-workspace-role-access";
import WorkspaceRoleSelect from "./workspace-role-select";

const DEFAULT_WORKSPACE_ROLE = "member";

type Props = {
  workspace: { id: string; name: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Custom instance roles that don't have access yet. */
  instanceRoles: readonly AdminRole[];
  workspaceRoleOptions: readonly string[];
};

function AddRoleAccessDialog({
  workspace,
  open,
  onOpenChange,
  instanceRoles,
  workspaceRoleOptions,
}: Props) {
  const { t } = useTranslation();
  const [roleId, setRoleId] = useState("");
  const [workspaceRole, setWorkspaceRole] = useState(DEFAULT_WORKSPACE_ROLE);
  const [wasOpen, setWasOpen] = useState(open);
  const { mutateAsync: grant, isPending } = useGrantAdminWorkspaceRoleAccess();

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setRoleId(instanceRoles[0]?.id ?? "");
      setWorkspaceRole(DEFAULT_WORKSPACE_ROLE);
    }
  }

  const selected = instanceRoles.find((role) => role.id === roleId);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspace || !selected) return;
    try {
      await grant({
        workspaceId: workspace.id,
        roleId: selected.id,
        workspaceRole,
      });
      onOpenChange(false);
    } catch {
      return;
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next || !isPending) onOpenChange(next);
      }}
    >
      <DialogPopup className="sm:max-w-md">
        <form className="contents" onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {t("settings:adminWorkspaces.roleAccess.addTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("settings:adminWorkspaces.roleAccess.addDescription", {
                name: workspace?.name ?? "",
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <div className="flex flex-col gap-4">
              <Field>
                <FieldLabel htmlFor="admin-role-access-role">
                  {t("settings:adminWorkspaces.roleAccess.instanceRole")}
                </FieldLabel>
                <Select
                  items={Object.fromEntries(
                    instanceRoles.map((role) => [role.id, role.name]),
                  )}
                  value={roleId}
                  disabled={isPending}
                  onValueChange={(next) => {
                    if (typeof next === "string") setRoleId(next);
                  }}
                >
                  <SelectTrigger id="admin-role-access-role">
                    <SelectValue>{selected?.name}</SelectValue>
                  </SelectTrigger>
                  <SelectPopup>
                    {instanceRoles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectPopup>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="admin-role-access-workspace-role">
                  {t("settings:adminWorkspaces.roleAccess.workspaceRole")}
                </FieldLabel>
                <WorkspaceRoleSelect
                  id="admin-role-access-workspace-role"
                  value={workspaceRole}
                  options={workspaceRoleOptions}
                  onValueChange={setWorkspaceRole}
                  disabled={isPending}
                />
              </Field>
              {selected ? (
                <p className="text-xs text-muted-foreground">
                  {t("settings:adminWorkspaces.roleAccess.addHint", {
                    count: selected.userCount,
                  })}
                </p>
              ) : null}
            </div>
          </DialogPanel>
          <DialogFooter>
            <DialogClose
              render={<Button type="button" variant="outline" />}
              disabled={isPending}
            >
              {t("common:actions.cancel")}
            </DialogClose>
            <Button type="submit" disabled={!selected || isPending}>
              {isPending
                ? t("settings:adminWorkspaces.roleAccess.adding")
                : t("settings:adminWorkspaces.roleAccess.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}

export default AddRoleAccessDialog;
