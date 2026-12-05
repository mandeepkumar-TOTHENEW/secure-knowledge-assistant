import { canAccessDoc, allowedDocTeams } from "../../src/access/canAccess.js";

describe("canAccessDoc", () => {
  it("allows all-team docs for any caller", () => {
    expect(canAccessDoc("engineering", "all")).toBe(true);
    expect(canAccessDoc("hr", "all")).toBe(true);
  });

  it("allows team-owned docs only for matching team", () => {
    expect(canAccessDoc("hr", "hr")).toBe(true);
    expect(canAccessDoc("finance", "finance")).toBe(true);
    expect(canAccessDoc("engineering", "hr")).toBe(false);
    expect(canAccessDoc("engineering", "finance")).toBe(false);
  });

  it("computes allowed doc teams", () => {
    expect(allowedDocTeams("finance")).toEqual(["all", "finance"]);
  });
});
