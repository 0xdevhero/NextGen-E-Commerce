# Phase 3: Process Flow & System Diagrams

This document defines the behavioral workflows, data flows, sequence diagrams, and state transitions for **NextGen E-Commerce**.

---

## 1. Use Case Summary (3 Actors)
- **Customer:** Register/Login, Smart Search & Filter, Cart & Single-Page Checkout, Pay (COD / Demo Digital / Wallet), Track Order, Write Verified Review, Flag Suspicious Review, Request Return & Track Refund, Use Wallet.
- **Seller:** Register/Login as Seller, Manage Shop Profile, Add/Edit/Delete Products, Update Price & Stock, View Incoming Orders.
- **Administrator:** Manage Users & Sellers, Update Order Status (`Shipped` / `Delivered`), Moderate Flagged Reviews, Update Return Lifecycle Status, Run Concurrency/ACID Test Simulator.

---

## 2. Proposed System DFD — Level 1
*(Can be used directly for **Figure 4.2** in the Lab Report)*

```mermaid
flowchart LR
    C["Customer"] -->|"Search & Filter"| P2(("2. Smart Search\n& Tagging"))
    P2 <-->|"Query Products & Tags"| DB_P[("Products & Categories DB")]

    C -->|"Checkout Request"| P3(("3. Atomic Order\n& Stock Lock"))
    P3 <-->|"ACID Stock Check/Deduct"| DB_P
    P3 -->|"Save Order"| DB_O[("Orders & Items DB")]
    P3 -->|"Process Payment / Wallet"| P4(("4. Payment\nGateway / Wallet"))
    P4 -->|"Record Payment"| DB_PAY[("Payments DB")]

    S["Seller"] -->|"Add/Update Stock"| DB_P
    P3 -.->|"SSE Live Stock Event"| C

    C -->|"Submit Review"| P5(("5. Verified Review\n& Auto-Flag Engine"))
    DB_O -->|"Verify Delivered Status"| P5
    P5 -->|"Save / Flag Review"| DB_R[("Reviews DB")]

    C -->|"Return Request"| P6(("6. Return & Wallet\nRefund Engine"))
    A["Admin"] -->|"Update Return Status\n& Moderate Reviews"| P6
    A -->|"Moderate"| DB_R
    P6 -->|"Log History"| DB_RET[("Returns & History DB")]
    P6 -->|"Auto Credit on Completed"| DB_U[("Users Wallet DB")]
```

---

## 3. Sequence Diagram 1: Atomic Checkout & Race Condition Prevention
*Scenario: Only **1 unit** remains in stock, and two customers (`Customer A` and `Customer B`) submit checkout requests simultaneously.*

```mermaid
sequenceDiagram
    participant UA as Customer A
    participant UB as Customer B
    participant API as Checkout API
    participant DB as Database (ACID Transaction)
    participant SSE as Live Stock Stream

    par Concurrent Requests
        UA->>API: POST /checkout (qty: 1)
        UB->>API: POST /checkout (qty: 1)
    end

    Note over API,DB: Customer A acquires DB Transaction Lock first
    API->>DB: BEGIN TRANSACTION
    API->>DB: UPDATE Products SET stock = stock - 1 WHERE id=X AND stock >= 1
    DB-->>API: 1 row updated (Success! Stock is now 0)
    API->>DB: INSERT Order + Order_Items + Payment
    API->>DB: COMMIT
    API-->>UA: 200 OK (Order Confirmed)
    API->>SSE: Broadcast { productId: X, newStock: 0 }
    SSE-->>UB: Live UI updates to "Out of Stock"

    Note over API,DB: Customer B's transaction runs next
    API->>DB: BEGIN TRANSACTION
    API->>DB: UPDATE Products SET stock = stock - 1 WHERE id=X AND stock >= 1
    DB-->>API: 0 rows updated (Insufficient Stock!)
    API->>DB: ROLLBACK
    API-->>UB: 409 Conflict ("Sorry, Out of Stock")
```

---

## 4. Sequence Diagram 2: Verified Review & Automated Flagging
*Scenario: Enforcing verified-purchase eligibility and detecting repetitive/burst spam reviews.*

```mermaid
sequenceDiagram
    participant C as Customer
    participant API as Review API
    participant DB as Database
    participant Admin as Admin Dashboard

    C->>API: POST /reviews (product_id, order_item_id, rating, comment)
    API->>DB: Check Order status == "Delivered" AND no existing review
    alt Not Delivered or Already Reviewed
        API-->>C: 403 Forbidden ("Only verified delivered buyers can review")
    else Verified Buyer
        API->>API: Run Auto-Flag Check (Duplicate comment? Burst > 3 in 1 min?)
        alt Suspicious Pattern Detected
            API->>DB: INSERT Review (verified_purchase=true, is_flagged=true, status="flagged")
            API-->>Admin: Highlight in Moderation Queue
        else Clean Review
            API->>DB: INSERT Review (verified_purchase=true, is_flagged=false, status="approved")
        end
        API-->>C: 201 Created ("Verified Purchase" Badge shown)
    end
```

---

## 5. State Machine: Return & Refund Lifecycle
*Step-by-step lifecycle from submission to automated wallet credit:*

```mermaid
stateDiagram-v2
    [*] --> Request_Submitted : Customer submits return
    Request_Submitted --> Under_Review : Admin opens request
    Under_Review --> Approved : Valid reason verified
    Under_Review --> Rejected : Invalid request
    Approved --> Return_in_Progress : Pickup / Courier started
    Return_in_Progress --> Refund_Processing : Item received at hub
    Refund_Processing --> Completed : Auto-credit Users.wallet_balance
    Completed --> [*]
    Rejected --> [*]
```
