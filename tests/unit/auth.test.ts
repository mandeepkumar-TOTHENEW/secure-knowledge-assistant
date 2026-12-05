import { buildApiKeyRegistry } from "../../src/config/index.js";
import {
  resolveTeamFromBearer,
  UnauthorizedError,
} from "../../src/auth/resolveTeam.js";

describe("resolveTeamFromBearer", () => {
  const registry = buildApiKeyRegistry();

  it("maps HR key to hr team", () => {
    expect(resolveTeamFromBearer("Bearer sk-test-hr-unit", registry)).toBe(
      "hr",
    );
  });

  it("rejects missing header", () => {
    expect(() => resolveTeamFromBearer(undefined, registry)).toThrow(
      UnauthorizedError,
    );
  });

  it("rejects unknown token", () => {
    expect(() => resolveTeamFromBearer("Bearer sk-unknown", registry)).toThrow(
      UnauthorizedError,
    );
  });
});
