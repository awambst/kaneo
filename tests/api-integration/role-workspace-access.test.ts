import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import db, { schema } from "../../apps/api/src/database";
import { createApp } from "../../apps/api/src/index";
import { syncRoleWorkspaceAccess } from "../../apps/api/src/role-access/sync-role-workspace-access";
import { readErrorBody } from "./helpers/error-body";
import {
  insertInstanceRole,
  insertUser,
  signInWithRole,
} from "./helpers/admin/instance-roles";
import {
  insertMembership,
  insertWorkspace,
  membershipOf,
} from "./helpers/admin/role-access";
import { signUpWithSession } from "./helpers/auth-session";
import { resetTestDatabase } from "./helpers/database";

beforeEach(resetTestDatabase);

type Grant = { id: string; roleId: string; roleName: string };

async function grant(
  api: Awaited<ReturnType<typeof signInWithRole>>["api"],
  workspaceId: string,
  roleId: string,
  workspaceRole = "member",
) {
  const response = await api(`/workspaces/${workspaceId}/role-access`, {
    method: "POST",
    body: { roleId, workspaceRole },
  });
  expect(response.status).toBe(201);
  const grants = (await response.json()) as Grant[];
  const created = grants.find((entry) => entry.roleId === roleId);
  if (!created) throw new Error("Grant missing from response");
  return created;
}

describe("role workspace access", () => {
  it("adds the role's holders and removes them with the access", async () => {
    const { app } = createApp();
    const admin = await signInWithRole(app, "admin");
    const role = await insertInstanceRole("engineering", []);
    const holder = await insertUser("engineering");
    const other = await insertUser("user");
    const workspace = await insertWorkspace();

    const created = await grant(admin.api, workspace.id, role.id, "viewer");
    expect(created.roleName).toBe("engineering");
    expect(await membershipOf(workspace.id, holder.id)).toEqual({
      role: "viewer",
      grantedByRole: true,
    });
    expect(await membershipOf(workspace.id, other.id)).toBeNull();

    const members = await admin.api(`/workspaces/${workspace.id}/members`);
    expect(await members.json()).toEqual([
      expect.objectContaining({ userId: holder.id, grantedByRole: true }),
    ]);

    const revoked = await admin.api(
      `/workspaces/${workspace.id}/role-access/${created.id}`,
      { method: "DELETE" },
    );
    expect(revoked.status).toBe(200);
    expect(await revoked.json()).toEqual([]);
    expect(await membershipOf(workspace.id, holder.id)).toBeNull();
  });

  it("leaves members added another way and owners", async () => {
    const { app } = createApp();
    const admin = await signInWithRole(app, "admin");
    const role = await insertInstanceRole("engineering", []);
    const manual = await insertUser("engineering");
    const promoted = await insertUser("engineering");
    const workspace = await insertWorkspace();
    await insertMembership(workspace.id, manual.id, "admin");

    const created = await grant(admin.api, workspace.id, role.id);
    expect(await membershipOf(workspace.id, manual.id)).toEqual({
      role: "admin",
      grantedByRole: false,
    });
    await db
      .update(schema.workspaceUserTable)
      .set({ role: "owner" })
      .where(eq(schema.workspaceUserTable.userId, promoted.id));

    await admin.api(`/workspaces/${workspace.id}/role-access/${created.id}`, {
      method: "DELETE",
    });
    expect(await membershipOf(workspace.id, manual.id)).not.toBeNull();
    expect(await membershipOf(workspace.id, promoted.id)).toMatchObject({
      role: "owner",
    });
  });

  it("follows instance role changes and sign-ups with the default role", async () => {
    const { app } = createApp();
    const admin = await signInWithRole(app, "admin");
    const role = await insertInstanceRole("engineering", []);
    const workspace = await insertWorkspace();
    await grant(admin.api, workspace.id, role.id);

    const user = await insertUser("user");
    const given = await admin.api(`/users/${user.id}`, {
      method: "PATCH",
      body: { role: "engineering" },
    });
    expect(given.status).toBe(200);
    expect(await membershipOf(workspace.id, user.id)).toMatchObject({
      grantedByRole: true,
    });

    await admin.api(`/users/${user.id}`, {
      method: "PATCH",
      body: { role: "user" },
    });
    expect(await membershipOf(workspace.id, user.id)).toBeNull();

    await db
      .insert(schema.instanceSettingsTable)
      .values({ id: "instance", defaultRoleId: role.id })
      .onConflictDoUpdate({
        target: schema.instanceSettingsTable.id,
        set: { defaultRoleId: role.id },
      });
    const signedUp = await signUpWithSession(app, {
      email: `new-${randomUUID()}@example.com`,
      name: "New",
    });
    expect(await membershipOf(workspace.id, signedUp.userId)).toEqual({
      role: "member",
      grantedByRole: true,
    });
  });

  it("gives the strongest role when two roles reach one workspace", async () => {
    const { app } = createApp();
    const admin = await signInWithRole(app, "admin");
    const viewers = await insertInstanceRole("viewers", []);
    const leads = await insertInstanceRole("leads", []);
    const workspace = await insertWorkspace();
    await grant(admin.api, workspace.id, viewers.id, "viewer");
    await grant(admin.api, workspace.id, leads.id, "admin");

    const user = await insertUser("viewers,leads");
    await syncRoleWorkspaceAccess(user.id);
    expect(await membershipOf(workspace.id, user.id)).toMatchObject({
      role: "admin",
    });
  });

  it("validates the request and requires the instance permissions", async () => {
    const { app } = createApp();
    const admin = await signInWithRole(app, "admin");
    const role = await insertInstanceRole("engineering", []);
    const workspace = await insertWorkspace();
    const path = `/workspaces/${workspace.id}/role-access`;

    const owner = await admin.api(path, {
      method: "POST",
      body: { roleId: role.id, workspaceRole: "owner" },
    });
    expect(owner.status).toBe(400);
    expect((await readErrorBody(owner)).code).toBe("UNKNOWN_WORKSPACE_ROLE");

    const unknownRole = await admin.api(path, {
      method: "POST",
      body: { roleId: "missing", workspaceRole: "member" },
    });
    expect(unknownRole.status).toBe(404);

    await grant(admin.api, workspace.id, role.id);
    const duplicate = await admin.api(path, {
      method: "POST",
      body: { roleId: role.id, workspaceRole: "viewer" },
    });
    expect(duplicate.status).toBe(409);

    await insertInstanceRole("reader", ["workspaces:read", "users:read"]);
    const reader = await signInWithRole(app, "reader");
    expect((await reader.api(path)).status).toBe(200);
    const denied = await reader.api(path, {
      method: "POST",
      body: { roleId: role.id, workspaceRole: "member" },
    });
    expect(denied.status).toBe(403);
  });
});
