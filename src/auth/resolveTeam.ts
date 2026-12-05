import { buildApiKeyRegistry, type Team } from "../config/index.js";

export class UnauthorizedError extends Error {
  readonly status = 401;

  constructor(message = "Invalid or missing API key") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export function resolveTeamFromBearer(
  authorizationHeader: string | undefined,
  registry = buildApiKeyRegistry(),
): Team {
  if (!authorizationHeader?.startsWith("Bearer ")) {
    throw new UnauthorizedError();
  }
  const token = authorizationHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new UnauthorizedError();
  }
  const team = registry.get(token);
  if (!team) {
    throw new UnauthorizedError();
  }
  return team;
}

export function resolveTeamFromToken(
  token: string,
  registry = buildApiKeyRegistry(),
): Team {
  const team = registry.get(token.trim());
  if (!team) {
    throw new UnauthorizedError();
  }
  return team;
}
