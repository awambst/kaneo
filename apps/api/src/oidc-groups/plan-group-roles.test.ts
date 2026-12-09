import { describe, expect, it } from "vite-plus/test";
import { planGroupRoles } from "./plan-group-roles";

const mappings = [
  { group: "kaneo-admins", role: "admin" },
  { group: "support-team", role: "support" },
  { group: "helpdesk", role: "support" },
];

describe("planGroupRoles", () => {
  it("adds the roles of matching groups", () => {
    expect(planGroupRoles("user", ["support-team"], mappings)).toBe("support");
  });

  it("removes mapped roles the groups no longer give", () => {
    expect(planGroupRoles("admin,support", ["helpdesk"], mappings)).toBe(
      "support",
    );
  });

  it("keeps roles no mapping mentions", () => {
    expect(planGroupRoles("auditor,support", [], mappings)).toBe("auditor");
  });

  it("falls back to user when nothing is left", () => {
    expect(planGroupRoles("support", ["other"], mappings)).toBe("user");
  });

  it("does not repeat a role two groups give", () => {
    expect(planGroupRoles("user", ["support-team", "helpdesk"], mappings)).toBe(
      "support",
    );
  });

  it("keeps the current order of unmapped roles", () => {
    expect(planGroupRoles("billing,auditor", ["kaneo-admins"], mappings)).toBe(
      "billing,auditor,admin",
    );
  });
});
