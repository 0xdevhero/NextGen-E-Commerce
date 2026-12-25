# 08 — Unified Support Portal Blueprint

## 1. Core Concept
- **Customer** (`/account/support`) and **Seller** (`/seller/support`) submit tickets from their respective dashboards.
- **Support Team** operates from a single unified portal (`/support`) where both Customer and Seller tickets arrive in one **Unified Inbox**.
- Every support team member has an individual account, and every action is tracked server-side in `AgentActivity`.
- *(Phone call / VoIP / Callback are deferred for a future phase.)*

---

## 2. Roles & Permissions

| Role | Capabilities | Restrictions |
|---|---|---|
| `support_agent` | Claim/reply to tickets, write internal notes, change status & priority, submit **Refund / Order Cancel approval requests** | Cannot directly approve refunds/cancellations, cannot view team-wide reports, cannot create agents |
| `support_lead` | All agent capabilities + assign/reassign tickets, **approve/reject Refund & Cancel requests**, view team performance & full activity log, create/manage `support_agent` accounts | — |
| *(Note: Admin portal `/admin` is strictly separated from Support operations `/support`.)* | | |

- **Login (`/support/login`):** Dedicated login page for support staff. No public self-registration; `support_lead` or `admin` provisions accounts (with forced password change on first login).

---

## 3. Support Portal Pages (`/support/*`)

### A. Unified Inbox (`/support`)
- **Tabs:** `Mine` | `Unassigned` | `All` | `Waiting` | `Resolved`
- **Filters:** Requester Type (`Customer` / `Seller`), Category, Priority, Assigned Agent, Search (Ticket ID, Email, Order ID)
- **3-Column Layout:**
  1. **Left (Ticket List):** Requester badge (`Customer`/`Seller`), Priority badge, SLA age timer, unread indicator.
  2. **Center (Conversation):** Chat-style `TicketMessage` timeline, Reply box, **Internal Note** toggle (`is_internal = true`, hidden from customer/seller), Image attachments, Canned replies.
  3. **Right (Context & Actions):** Customer profile (orders, wallet, past tickets) or Seller profile (shop info, verification, products), linked Order summary, Assign/Priority/Status controls, **Request Refund / Cancel** button (Lead can directly Approve).

### B. Agent Self-Dashboard (`/support/me`)
- Availability toggle: `ONLINE` | `AWAY` | `OFFLINE`
- Personal stats: Tickets resolved (today/week), Avg First Response Time, Avg Customer Rating
- Personal **Activity Log** timeline

### C. Team Lead Dashboard (`/support/team`) — *`support_lead` & `admin` only*
- Live Team Monitor table (Status, Open tickets, Today resolved, Avg First Response, Avg Rating)
- **Pending Approvals Queue** (Refund / Cancel requests from agents)
- Filterable Team Activity Log + CSV Export
- SLA breach alerts & Agent account management

---

## 4. Database Schema Additions

- `TicketStatus` enum: `OPEN`, `IN_PROGRESS`, `WAITING_ON_CUSTOMER`, `WAITING_ON_SELLER`, `RESOLVED`, `CLOSED`
- `TicketPriority` enum: `LOW`, `NORMAL`, `HIGH`, `URGENT`
- `TicketCategory` enum: `ORDER`, `DELIVERY`, `PAYMENT`, `RETURN_REFUND`, `WALLET`, `ACCOUNT`, `PRODUCT`, `SELLER_PAYOUT`, `OTHER`
- Models: `SupportTicket`, `TicketMessage`, `AgentActivity`, `AgentStatus`, `SupportApproval`

---

## 5. Automation & Security Rules
- **Auto-Status:** Agent reply → `WAITING_ON_CUSTOMER` / `WAITING_ON_SELLER`; Requester reply → `OPEN`; `RESOLVED` + 7 days inactivity → `CLOSED`.
- **Auto-Priority:** `PAYMENT` / `WALLET` categories default to `HIGH`.
- **Auto-Assign (Round-Robin):** Assigns new tickets to the `ONLINE` agent with the fewest open tickets (or leaves `Unassigned` if none online).
- **Security:** `is_internal` messages are stripped from customer/seller APIs; `order_id` ownership is verified server-side on ticket creation; all `AgentActivity` rows are written server-side.
