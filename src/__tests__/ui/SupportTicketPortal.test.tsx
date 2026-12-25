import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SupportTicketPortal } from "@/components/SupportTicketPortal";

describe("SupportTicketPortal (UI)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ tickets: [], orders: [] }),
    }) as unknown as typeof fetch;
  });

  it("renders customer help portal and opens New Ticket form", async () => {
    render(<SupportTicketPortal mode="customer" />);

    expect(screen.getByText("Help & Support Tickets")).toBeInTheDocument();
    const newBtn = screen.getByRole("button", { name: /new ticket/i });
    fireEvent.click(newBtn);

    expect(await screen.findByText("Open a New Support Ticket")).toBeInTheDocument();
    expect(screen.getByText("Link an Order (optional)")).toBeInTheDocument();
  });

  it("renders seller support portal without customer order dropdown", async () => {
    render(<SupportTicketPortal mode="seller" />);

    expect(screen.getByText("Seller Support Tickets")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /new ticket/i }));

    expect(await screen.findByText("Open a New Support Ticket")).toBeInTheDocument();
    expect(screen.queryByText("Link an Order (optional)")).not.toBeInTheDocument();
  });
});
