import { z } from "../../openapi";

export const roleAccessParam = z.object({
  workspaceId: z.string(),
  grantId: z.string(),
});

export const grantRoleAccessBody = z.object({
  roleId: z.string().min(1).openapi({
    description:
      "A custom instance role. Built-in administrators already reach every workspace.",
  }),
  workspaceRole: z.string().min(1).max(100).openapi({
    description:
      "The role holders get in the workspace: a built-in role (viewer, member, admin) or one of the workspace's custom roles. Not owner.",
    example: "member",
  }),
});

export const roleAccessSchema = z
  .object({
    id: z.string(),
    roleId: z.string(),
    roleName: z.string(),
    workspaceRole: z.string(),
    createdAt: z.string().openapi({ format: "date-time" }),
  })
  .openapi("WorkspaceRoleAccess");

export const roleAccessListSchema = z.array(roleAccessSchema).openapi({
  description: "Instance roles whose holders are members of the workspace.",
});
