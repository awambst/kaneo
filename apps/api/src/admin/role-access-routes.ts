import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import { requireUserSession } from "../utils/require-user-session";
import { adminAuditRequest } from "./audit/admin-audit-request";
import grantWorkspaceRoleAccess from "./controllers/grant-workspace-role-access";
import listWorkspaceRoleAccess from "./controllers/list-workspace-role-access";
import revokeWorkspaceRoleAccess from "./controllers/revoke-workspace-role-access";
import {
  grantRoleAccessBody,
  roleAccessListSchema,
  roleAccessParam,
} from "./role-access/schema";
import { requireInstancePermission } from "./roles/require-instance-permission";
import { adminWorkspaceParam } from "./schema";

const forbidden = errorResponse(
  "The caller lacks the instance permission or used an API key",
);

const listRoleAccessRoute = createRoute({
  method: "get",
  operationId: "listAdminWorkspaceRoleAccess",
  path: "/{workspaceId}/role-access",
  tags: ["Admin"],
  summary: "List a workspace's role access",
  description:
    "List the custom instance roles whose holders are members of the workspace, with the workspace role each gives. Requires the `workspaces:read` instance permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("workspaces:read"),
  ] as const,
  request: { params: adminWorkspaceParam },
  responses: {
    200: jsonResponse("Role access by role name", roleAccessListSchema),
    403: forbidden,
    404: errorResponse("Workspace not found"),
  },
});

const grantRoleAccessRoute = createRoute({
  method: "post",
  operationId: "grantAdminWorkspaceRoleAccess",
  path: "/{workspaceId}/role-access",
  tags: ["Admin"],
  summary: "Give a role access to a workspace",
  description:
    "Make everyone who holds a custom instance role a member of the workspace with the given workspace role, now and whenever someone gets the role. Members it adds are removed when they lose the role or the access is removed; members added another way and owners are kept. Requires the `workspaces:manage` and `users:read` instance permissions; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("workspaces:manage", "users:read"),
  ] as const,
  request: {
    params: adminWorkspaceParam,
    body: {
      required: true,
      content: { "application/json": { schema: grantRoleAccessBody } },
    },
  },
  responses: {
    201: jsonResponse("Updated role access", roleAccessListSchema),
    400: errorResponse("Unknown workspace role, or owner was requested"),
    403: forbidden,
    404: errorResponse("Workspace or role not found"),
    409: errorResponse("The role already has access (code ROLE_ACCESS_EXISTS)"),
  },
});

const revokeRoleAccessRoute = createRoute({
  method: "delete",
  operationId: "revokeAdminWorkspaceRoleAccess",
  path: "/{workspaceId}/role-access/{grantId}",
  tags: ["Admin"],
  summary: "Remove a role's access to a workspace",
  description:
    "Stop giving a role's holders membership. Members the access added are removed unless another role still gives them access or they became the owner. Requires the `workspaces:manage` instance permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("workspaces:manage"),
  ] as const,
  request: { params: roleAccessParam },
  responses: {
    200: jsonResponse("Updated role access", roleAccessListSchema),
    403: forbidden,
    404: errorResponse("Workspace or role access not found"),
  },
});

const adminRoleAccessRoutes = apiRouter()
  .openapi(listRoleAccessRoute, async (c) =>
    c.json(
      await listWorkspaceRoleAccess(c.req.valid("param").workspaceId),
      200,
    ),
  )
  .openapi(grantRoleAccessRoute, async (c) =>
    c.json(
      await grantWorkspaceRoleAccess(
        { ...c.req.valid("param"), ...c.req.valid("json") },
        adminAuditRequest(c),
      ),
      201,
    ),
  )
  .openapi(revokeRoleAccessRoute, async (c) =>
    c.json(
      await revokeWorkspaceRoleAccess(
        c.req.valid("param"),
        adminAuditRequest(c),
      ),
      200,
    ),
  );

export default adminRoleAccessRoutes;
