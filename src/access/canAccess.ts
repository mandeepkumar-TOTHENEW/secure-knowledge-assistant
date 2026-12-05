import type { Team } from "../config/index.js";

export type DocTeam = Team | "all";

/** Server-side ACL: callers see `all` plus their own team namespace. */
export function canAccessDoc(callerTeam: Team, docTeam: DocTeam): boolean {
  return docTeam === "all" || docTeam === callerTeam;
}

export function allowedDocTeams(callerTeam: Team): DocTeam[] {
  return ["all", callerTeam];
}
