import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import db, { schema } from "../../apps/api/src/database";
import { createApp } from "../../apps/api/src/index";
import { readErrorBody } from "./helpers/error-body";
import { readAuditLog } from "./helpers/admin/read-audit-log";
import {
  insertInstanceRole,
  signInWithRole,
} from "./helpers/admin/instance-roles";
import { insertWorkspace, membershipOf } from "./helpers/admin/role-access";
import { signInWithCustomOAuth } from "./helpers/custom-oauth";
import { resetTestDatabase } from "./helpers/database";

vi.hoisted(() => {
  process.env.CUSTOM_OAUTH_CLIENT_ID = "kaneo-test";
  process.env.CUSTOM_OAUTH_CLIENT_SECRET = "kaneo-test-secret";
  process.env.CUSTOM_OAUTH_AUTHORIZATION_URL =
    "https://idp.example.com/authorize";
  process.env.CUSTOM_OAUTH_TOKEN_URL = "https://idp.example.com/token";
});

const SUBJECT = "provider-subject-groups";
const EMAIL = "groups@example.com";

function claims(overrides: Record<string, unknown> = {}) {
  return {
    sub: SUBJECT,
    email: EMAIL,
    email_verified: true,
    name: "Group Member",
    ...overrides,
  };
}

async function linkedUser(role: string) {
  const id = `user-${randomUUID()}`;
  await db
    .insert(schema.userTable)
    .values({ id, email: EMAIL, emailVerified: true, name: "Linked", role });
  await db
    .insert(schema.accountTable)
    .values({ accountId: SUBJECT, providerId: "custom", userId: id });
  return id;
}

async function roleOf(email: string) {
  const [user] = await db
    .select({ id: schema.userTable.id, role: schema.userTable.role })
    .from(schema.userTable)
    .where(eq(schema.userTable.email, email));
  return user;
}

async function setup() {
  const { app } = createApp();
  const admin = await signInWithRole(app, "admin");
  const engineering = await insertInstanceRole("engineering", []);
  const response = await admin.api("/group-mappings", {
    method: "PUT",
    body: {
      claim: "groups",
      mappings: [
        { group: "eng", role: "engineering" },
        { group: "kaneo-admins", role: "admin" },
      ],
    },
  });
  expect(response.status).toBe(200);
  return { app, admin, engineering };
}

async function oidcSignIn(
  app: ReturnType<typeof createApp>["app"],
  extra: Record<string, unknown>,
) {
  const response = await signInWithCustomOAuth(app, claims(extra));
  expect(response.status).toBe(302);
  vi.unstubAllGlobals();
}

describe("OIDC group role mappings", () => {
  beforeEach(resetTestDatabase);
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gives and takes mapped roles, and the workspaces they reach", async () => {
    const { app, admin, engineering } = await setup();
    const workspace = await insertWorkspace();
    await admin.api(`/workspaces/${workspace.id}/role-access`, {
      method: "POST",
      body: { roleId: engineering.id, workspaceRole: "member" },
    });

    await oidcSignIn(app, { groups: ["eng", "unrelated"] });
    const user = await roleOf(EMAIL);
    expect(user?.role).toBe("engineering");
    expect(await membershipOf(workspace.id, user?.id ?? "")).toMatchObject({
      grantedByRole: true,
    });
    const log = (await readAuditLog()).filter(
      (entry) =>
        entry.action === "user.role_changed" && entry.targetId === user?.id,
    );
    expect(log[0]?.actorUserId).toBeNull();
    expect(log[0]?.metadata).toMatchObject({
      to: "engineering",
      source: "oidc_groups",
    });

    await oidcSignIn(app, { groups: [] });
    expect((await roleOf(EMAIL))?.role).toBe("user");
    expect(await membershipOf(workspace.id, user?.id ?? "")).toBeNull();
  });

  it("keeps unmapped roles and ignores a missing claim", async () => {
    const { app } = await setup();
    await insertInstanceRole("auditor", ["audit:read"]);
    await linkedUser("auditor");

    await oidcSignIn(app, { groups: ["eng"] });
    expect((await roleOf(EMAIL))?.role).toBe("auditor,engineering");

    await oidcSignIn(app, {});
    expect((await roleOf(EMAIL))?.role).toBe("auditor,engineering");
  });

  it("reads a nested claim", async () => {
    const { app, admin } = await setup();
    const current = (await (await admin.api("/group-mappings")).json()) as {
      mappings: unknown[];
    };
    await admin.api("/group-mappings", {
      method: "PUT",
      body: { claim: "realm_access.roles", mappings: current.mappings },
    });

    await oidcSignIn(app, { realm_access: { roles: ["eng"] } });
    expect((await roleOf(EMAIL))?.role).toBe("engineering");
  });

  it("never removes the last administrator", async () => {
    const { app } = createApp();
    await insertInstanceRole("engineering", []);
    await db.insert(schema.oidcGroupRoleMappingTable).values([
      { group: "kaneo-admins", role: "admin" },
      { group: "eng", role: "engineering" },
    ]);
    await linkedUser("admin");

    await oidcSignIn(app, { groups: ["eng"] });
    expect((await roleOf(EMAIL))?.role).toBe("engineering,admin");
  });

  it("validates mappings and protects mapped roles", async () => {
    const { admin, engineering } = await setup();

    for (const role of ["user", "missing"]) {
      const invalid = await admin.api("/group-mappings", {
        method: "PUT",
        body: { claim: "groups", mappings: [{ group: "eng", role }] },
      });
      expect(invalid.status).toBe(400);
      expect((await readErrorBody(invalid)).code).toBe("UNKNOWN_ROLE");
    }

    const deleted = await admin.api(`/roles/${engineering.id}`, {
      method: "DELETE",
    });
    expect(deleted.status).toBe(409);
    expect((await readErrorBody(deleted)).code).toBe("ROLE_IS_MAPPED");

    await admin.api(`/roles/${engineering.id}`, {
      method: "PUT",
      body: { name: "platform", permissions: [] },
    });
    const mappings = await (await admin.api("/group-mappings")).json();
    expect(mappings).toEqual({
      claim: "groups",
      mappings: [
        { group: "eng", role: "platform" },
        { group: "kaneo-admins", role: "admin" },
      ],
    });
  });

  it("is limited to administrators", async () => {
    const { app } = createApp();
    await insertInstanceRole("support", ["users:read", "users:update"]);
    const support = await signInWithRole(app, "support");
    expect((await support.api("/group-mappings")).status).toBe(403);
  });
});
