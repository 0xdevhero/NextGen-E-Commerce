// @vitest-environment node
import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { signSessionToken, verifySessionToken } from "@/lib/jwt";
import { getDashboardPathForRole } from "@/lib/auth";

describe("JWT & Role Routing (Unit)", () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = "test-secret-for-vitest-32-chars-min";
  });

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  it("signs and verifies a valid session token", async () => {
    const token = await signSessionToken({
      userId: 7,
      email: "karim.support@nextgen.bd",
      name: "Karim Ahmed",
      role: "support_agent",
    });

    const verified = await verifySessionToken(token);
    expect(verified).toEqual({
      userId: 7,
      email: "karim.support@nextgen.bd",
      name: "Karim Ahmed",
      role: "support_agent",
    });
  });

  it("returns null for tampered or invalid tokens", async () => {
    expect(await verifySessionToken("invalid.token.value")).toBeNull();
  });

  it("throws when JWT_SECRET is missing", async () => {
    delete process.env.JWT_SECRET;
    await expect(
      signSessionToken({
        userId: 1,
        email: "a@b.com",
        name: "Test",
        role: "customer",
      })
    ).rejects.toThrow("JWT_SECRET");
  });

  it("maps every role to its dedicated dashboard path", () => {
    expect(getDashboardPathForRole("admin")).toBe("/admin");
    expect(getDashboardPathForRole("seller")).toBe("/seller");
    expect(getDashboardPathForRole("support_agent")).toBe("/support");
    expect(getDashboardPathForRole("support_lead")).toBe("/support");
    expect(getDashboardPathForRole("customer")).toBe("/account");
  });
});
