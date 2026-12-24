import { describe, expect, it } from "vite-plus/test";
import {
  addGroupMappingRow,
  isGroupClaimValid,
  isGroupMappingDraftChanged,
  toGroupMappingDraft,
  toGroupMappingsRequest,
} from "./group-mapping-draft";

const saved = {
  claim: "groups",
  mappings: [{ group: "kaneo-admins", role: "admin" }],
};

describe("group mapping draft", () => {
  it("round-trips the saved mappings unchanged", () => {
    const draft = toGroupMappingDraft(saved);
    expect(toGroupMappingsRequest(draft)).toEqual(saved);
    expect(isGroupMappingDraftChanged(draft, saved)).toBe(false);
  });

  it("drops empty rows and trims groups", () => {
    const draft = addGroupMappingRow(toGroupMappingDraft(saved), "support");
    expect(isGroupMappingDraftChanged(draft, saved)).toBe(false);
    draft.rows[1] = { ...draft.rows[1], group: "  helpdesk " };
    expect(toGroupMappingsRequest(draft).mappings).toEqual([
      { group: "kaneo-admins", role: "admin" },
      { group: "helpdesk", role: "support" },
    ]);
    expect(isGroupMappingDraftChanged(draft, saved)).toBe(true);
  });

  it("gives new rows unique keys", () => {
    const draft = addGroupMappingRow(
      addGroupMappingRow(toGroupMappingDraft(saved), "admin"),
      "admin",
    );
    expect(new Set(draft.rows.map((row) => row.key)).size).toBe(3);
  });

  it("accepts claim names and dotted paths only", () => {
    expect(isGroupClaimValid("groups")).toBe(true);
    expect(isGroupClaimValid("realm_access.roles")).toBe(true);
    expect(isGroupClaimValid("")).toBe(false);
    expect(isGroupClaimValid("a..b")).toBe(false);
    expect(isGroupClaimValid("has space")).toBe(false);
  });
});
