import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DashboardShell } from "@/components/DashboardShell";

const mockToggleSidebar = vi.fn();
const mockLogout = vi.fn();
const mockUseApp = vi.fn();

vi.mock("@/context/AppContext", () => ({
  useApp: () => mockUseApp(),
}));

describe("DashboardShell Web Design & Layout (UI)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseApp.mockReturnValue({
      user: { user_id: 1, name: "System Admin", role: "admin" },
      logout: mockLogout,
      sidebarOpen: true,
      toggleSidebar: mockToggleSidebar,
    });
  });

  it("renders sidebar title, navigation items, and Logout button", () => {
    render(
      <DashboardShell
        title="Admin Console"
        subtitle="Platform Operations"
        theme="dark"
        items={[
          { href: "/admin", label: "Command Center", icon: <span>IC</span>, exact: true },
          { href: "/admin/orders", label: "Orders", icon: <span>OR</span> },
        ]}
      >
        <div>Main Content Area</div>
      </DashboardShell>
    );

    expect(screen.getByText("Admin Console")).toBeInTheDocument();
    expect(screen.getByText("Command Center")).toBeInTheDocument();
    expect(screen.getByText("Orders")).toBeInTheDocument();
    expect(screen.getByText("Main Content Area")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /logout/i })).toBeInTheDocument();
    // Dark theme (Admin/Support) should NOT show "Shop" shortcut button
    expect(screen.queryByTitle("Back to Storefront")).not.toBeInTheDocument();
  });

  it("hides sidebar when sidebarOpen is false and triggers toggleSidebar on click", () => {
    const { rerender } = render(
      <DashboardShell title="My Account" items={[]}>
        <div>Account Body</div>
      </DashboardShell>
    );

    const hideBtn = screen.getByTitle("Hide Sidebar");
    fireEvent.click(hideBtn);
    expect(mockToggleSidebar).toHaveBeenCalledTimes(1);

    mockUseApp.mockReturnValue({
      user: { user_id: 1, name: "Customer", role: "customer" },
      logout: mockLogout,
      sidebarOpen: false,
      toggleSidebar: mockToggleSidebar,
    });

    rerender(
      <DashboardShell title="My Account" items={[]}>
        <div>Account Body</div>
      </DashboardShell>
    );

    expect(screen.queryByText("My Account")).not.toBeInTheDocument();
    expect(screen.getByText("Account Body")).toBeInTheDocument();
  });
});
