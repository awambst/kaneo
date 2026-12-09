import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import { readGroupMappings } from "../oidc-groups/read-group-mappings";
import { requireUserSession } from "../utils/require-user-session";
import { adminAuditRequest } from "./audit/admin-audit-request";
import updateGroupMappings from "./controllers/update-group-mappings";
import { groupMappingsSchema } from "./group-mappings/schema";
import { requireInstancePermission } from "./roles/require-instance-permission";

const forbidden = errorResponse(
  "The caller lacks the instance permission or used an API key",
);

const getGroupMappingsRoute = createRoute({
  method: "get",
  operationId: "getOidcGroupMappings",
  path: "/",
  tags: ["Admin"],
  summary: "Get OIDC group role mappings",
  description:
    "Read the OIDC claim that holds a user's groups and the instance role each group gives. Requires the `roles:manage` permission, which only the built-in `admin` role has; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("roles:manage"),
  ] as const,
  responses: {
    200: jsonResponse("Group role mappings", groupMappingsSchema),
    403: forbidden,
  },
});

const updateGroupMappingsRoute = createRoute({
  method: "put",
  operationId: "updateOidcGroupMappings",
  path: "/",
  tags: ["Admin"],
  summary: "Replace OIDC group role mappings",
  description:
    "Replace the groups claim and every group → instance role mapping. At each sign-in through the custom OIDC provider, users get the mapped roles of their groups and lose mapped roles of groups they left; other roles are kept, and the last administrator keeps `admin`. Requires the `roles:manage` permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("roles:manage"),
  ] as const,
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: groupMappingsSchema } },
    },
  },
  responses: {
    200: jsonResponse("Updated group role mappings", groupMappingsSchema),
    400: errorResponse("Invalid claim, or a role that doesn't exist"),
    403: forbidden,
  },
});

const adminGroupMappingRoutes = apiRouter()
  .openapi(getGroupMappingsRoute, async (c) =>
    c.json(await readGroupMappings(), 200),
  )
  .openapi(updateGroupMappingsRoute, async (c) =>
    c.json(
      await updateGroupMappings(c.req.valid("json"), adminAuditRequest(c)),
      200,
    ),
  );

export default adminGroupMappingRoutes;
