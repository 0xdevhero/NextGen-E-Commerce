import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// Mock next/navigation for UI component tests
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

// Default fetch mock (overridden per test when needed)
if (!globalThis.fetch) {
  globalThis.fetch = vi.fn();
}
