import { describe, expect, it } from "vitest";
import type { Company } from "../types";
import { pickCompany } from "./pickCompany";

const co = (id: string): Company => ({
  id,
  name: id,
  slug: id,
  createdAt: "2026-01-01T00:00:00Z",
  notificationEmails: [],
});
const older = co("older");
const newer = co("newer");

describe("pickCompany", () => {
  it("keeps the company saved in this browser", () => {
    expect(pickCompany([older, newer], { older: "admin", newer: "admin" }, "newer")).toBe(newer);
  });

  it("keeps a saved member company: the choice was made on purpose", () => {
    expect(pickCompany([older, newer], { older: "member", newer: "admin" }, "older")).toBe(older);
  });

  it("prefers an admin company when nothing is saved", () => {
    expect(pickCompany([older, newer], { older: "member", newer: "admin" }, null)).toBe(newer);
  });

  it("prefers an admin company when the saved one is gone", () => {
    expect(pickCompany([older, newer], { older: "member", newer: "admin" }, "removed")).toBe(newer);
  });

  it("falls back to the first company when the account admins none", () => {
    expect(pickCompany([older, newer], { older: "member", newer: "member" }, null)).toBe(older);
  });

  it("returns null with no companies", () => {
    expect(pickCompany([], {}, null)).toBeNull();
  });
});
