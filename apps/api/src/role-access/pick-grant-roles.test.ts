import { describe, expect, it } from "vite-plus/test";
import { pickGrantRoles } from "./pick-grant-roles";

const at = (ms: number) => new Date(ms);

describe("pickGrantRoles", () => {
  it("gives one role per workspace", () => {
    const roles = pickGrantRoles([
      { workspaceId: "a", workspaceRole: "member", createdAt: at(1) },
      { workspaceId: "b", workspaceRole: "viewer", createdAt: at(2) },
    ]);
    expect(Object.fromEntries(roles)).toEqual({ a: "member", b: "viewer" });
  });

  it("prefers the strongest built-in role", () => {
    const roles = pickGrantRoles([
      { workspaceId: "a", workspaceRole: "viewer", createdAt: at(1) },
      { workspaceId: "a", workspaceRole: "qa", createdAt: at(0) },
      { workspaceId: "a", workspaceRole: "admin", createdAt: at(3) },
    ]);
    expect(roles.get("a")).toBe("admin");
  });

  it("falls back to the earliest grant between custom roles", () => {
    const roles = pickGrantRoles([
      { workspaceId: "a", workspaceRole: "qa", createdAt: at(5) },
      { workspaceId: "a", workspaceRole: "design", createdAt: at(2) },
    ]);
    expect(roles.get("a")).toBe("design");
  });
});
