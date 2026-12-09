import { z } from "../../openapi";

const MAX_MAPPINGS = 200;

const groupMapping = z.object({
  group: z.string().trim().min(1).max(200).openapi({
    description: "A group name exactly as the identity provider sends it.",
    example: "kaneo-admins",
  }),
  role: z.string().min(1).max(64).openapi({
    description: "`admin` or the name of a custom instance role.",
    example: "admin",
  }),
});

export const groupMappingsSchema = z
  .object({
    claim: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .regex(
        /^[^.\s]+(\.[^.\s]+)*$/,
        "Use a claim name, or a dotted path such as realm_access.roles",
      )
      .openapi({
        description:
          "The OIDC claim holding the user's groups. A dotted path reads a nested claim, such as `realm_access.roles`.",
        example: "groups",
      }),
    mappings: z.array(groupMapping).max(MAX_MAPPINGS).openapi({
      description:
        "Members of a group get its role at each sign-in through the custom OIDC provider and lose it when they leave the group. Roles no mapping names are left as they are.",
    }),
  })
  .openapi("OidcGroupMappings");
