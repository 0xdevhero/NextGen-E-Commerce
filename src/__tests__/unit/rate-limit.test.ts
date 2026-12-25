import { describe, expect, it, vi, afterEach } from "vitest";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

describe("Rate Limiter (Unit)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests within limit and blocks once exceeded", () => {
    const key = `test:${Date.now()}`;
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);

    const blocked = checkRateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("resets rate limit after window expires", () => {
    vi.useFakeTimers();
    const key = "test:window-reset";
    expect(checkRateLimit(key, 1, 1000).allowed).toBe(true);
    expect(checkRateLimit(key, 1, 1000).allowed).toBe(false);

    vi.advanceTimersByTime(1100);
    expect(checkRateLimit(key, 1, 1000).allowed).toBe(true);
  });

  it("extracts client IP from x-forwarded-for or x-real-ip", () => {
    const h1 = new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" });
    expect(getClientIp(h1)).toBe("203.0.113.10");

    const h2 = new Headers({ "x-real-ip": "198.51.100.5" });
    expect(getClientIp(h2)).toBe("198.51.100.5");

    expect(getClientIp(new Headers())).toBe("unknown");
  });
});
