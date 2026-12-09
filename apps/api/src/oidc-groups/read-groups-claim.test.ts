import { describe, expect, it } from "vite-plus/test";
import { readGroupsClaim } from "./read-groups-claim";

describe("readGroupsClaim", () => {
  it("reads a top-level array", () => {
    expect(readGroupsClaim({ groups: ["a", "b"] }, "groups")).toEqual([
      "a",
      "b",
    ]);
  });

  it("follows a dotted path", () => {
    expect(
      readGroupsClaim(
        { realm_access: { roles: ["dev"] } },
        "realm_access.roles",
      ),
    ).toEqual(["dev"]);
  });

  it("accepts a single string", () => {
    expect(readGroupsClaim({ groups: "dev" }, "groups")).toEqual(["dev"]);
  });

  it("drops non-string entries", () => {
    expect(readGroupsClaim({ groups: ["dev", 1, null] }, "groups")).toEqual([
      "dev",
    ]);
  });

  it("returns null when the claim is missing or malformed", () => {
    expect(readGroupsClaim({}, "groups")).toBeNull();
    expect(readGroupsClaim({ groups: { a: 1 } }, "groups")).toBeNull();
    expect(
      readGroupsClaim({ realm_access: "x" }, "realm_access.roles"),
    ).toBeNull();
  });

  it("ignores inherited properties", () => {
    expect(readGroupsClaim({}, "constructor")).toBeNull();
    expect(readGroupsClaim({ a: {} }, "a.__proto__")).toBeNull();
  });
});
