import type { Company, Role } from "../types";

/** Which company the signed-in app opens on.
 *
 * 1. The company picked from the dropdown in this browser, if the account
 *    still belongs to it.
 * 2. Otherwise the first company where the account is an admin.
 * 3. Otherwise the first company.
 *
 * Step 2 matters when the saved choice is missing: a new domain, a new
 * browser or cleared storage. Without it, an account that admins one company
 * but is a member of an older one lands in the member view, which only shows
 * Published Templates and hides every admin page. */
export function pickCompany(
  companies: Company[],
  roleByCompany: Record<string, Role>,
  savedId: string | null,
): Company | null {
  return (
    companies.find((c) => c.id === savedId) ??
    companies.find((c) => roleByCompany[c.id] === "admin") ??
    companies[0] ??
    null
  );
}
