import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Navbar, TopBrandBar } from "@/components/Navbar";

const mockUseApp = vi.fn();

vi.mock("@/context/AppContext", () => ({
  useApp: () => mockUseApp(),
}));

describe("Navbar & TopBrandBar Role Isolation (UI)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ notifications: [], unreadCount: 0 }),
    }) as unknown as typeof fetch;
  });

  it("renders NextGen E-Commerce branding and sidebar toggle in TopBrandBar", () => {
    mockUseApp.mockReturnValue({
      user: null,
      cartCount: 2,
      sidebarOpen: true,
      toggleSidebar: vi.fn(),
      logout: vi.fn(),
    });

    render(<TopBrandBar />);
    expect(screen.getByText("NextGen")).toBeInTheDocument();
    expect(screen.getByText("E-Commerce")).toBeInTheDocument();
    expect(screen.getByLabelText("Hide Sidebar")).toBeInTheDocument();
    expect(screen.getByText("Checkout")).toBeInTheDocument();
  });

  it("shows shopping links for customer and hides them for support_agent and admin", () => {
    mockUseApp.mockReturnValue({
      user: { user_id: 1, name: "Hero", role: "customer", wallet_balance: 500 },
      cartCount: 1,
      sidebarOpen: true,
      toggleSidebar: vi.fn(),
      logout: vi.fn(),
    });

    const { rerender } = render(<Navbar />);
    expect(screen.getByText("Shop")).toBeInTheDocument();
    expect(screen.getByText("My Account")).toBeInTheDocument();
    expect(screen.getByText("Wallet")).toBeInTheDocument();

    // Support Agent should NOT see shopping links
    mockUseApp.mockReturnValue({
      user: { user_id: 7, name: "Karim", role: "support_agent", wallet_balance: 0 },
      cartCount: 0,
      sidebarOpen: true,
      toggleSidebar: vi.fn(),
      logout: vi.fn(),
    });
    rerender(<Navbar />);
    expect(screen.queryByText("Shop")).not.toBeInTheDocument();
    expect(screen.queryByText("Checkout")).not.toBeInTheDocument();
    expect(screen.getByText("Support Desk")).toBeInTheDocument();

    // Admin should NOT see shopping links or Support Desk
    mockUseApp.mockReturnValue({
      user: { user_id: 5, name: "Admin", role: "admin", wallet_balance: 0 },
      cartCount: 0,
      sidebarOpen: true,
      toggleSidebar: vi.fn(),
      logout: vi.fn(),
    });
    rerender(<Navbar />);
    expect(screen.queryByText("Shop")).not.toBeInTheDocument();
    expect(screen.queryByText("Support Desk")).not.toBeInTheDocument();
    expect(screen.getByText("Admin Console")).toBeInTheDocument();
  });
});
