# Phase 2: Database Design & Enhanced ERD

This document defines the complete relational database design for the **NextGen E-Commerce** platform. It preserves all 9 core tables from **Chapter 4.3** of the Lab Report while adding the fields and constraints required by the Project Proposal (Smart Search, Automated Review Flagging, Automated Wallet Refunds, and Audit History).

---

## 1. Entity-Relationship Diagram (ERD)
*(Can be used directly for **Figure 4.3** in the Lab Report)*

```mermaid
erDiagram
    USERS ||--o| SELLERS : "can be a"
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ RETURNS : "requests"

    SELLERS ||--o{ PRODUCTS : "lists"
    CATEGORIES ||--o{ PRODUCTS : "contains"

    ORDERS ||--|{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ PAYMENTS : "paid via"

    PRODUCTS ||--o{ ORDER_ITEMS : "ordered in"
    PRODUCTS ||--o{ REVIEWS : "receives"

    ORDER_ITEMS ||--o| REVIEWS : "verified for"
    ORDER_ITEMS ||--o| RETURNS : "can have"
    RETURNS ||--o{ RETURN_STATUS_HISTORY : "tracks"
```

---

## 2. Table-by-Table Data Dictionary

### 1. `Users` Table
Stores customer, seller, and administrator accounts.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `user_id` | `INT` | `PK, AUTO_INCREMENT` | Unique user identifier |
| `name` | `VARCHAR(100)` | `NOT NULL` | Full name |
| `email` | `VARCHAR(100)` | `UNIQUE, NOT NULL` | Login email address |
| `password` | `VARCHAR(255)` | `NOT NULL` | `bcrypt` hashed password |
| `phone` | `VARCHAR(20)` | `NULL` | Contact phone number |
| `address` | `VARCHAR(255)` | `NULL` | Default shipping address |
| `role` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'customer'` | `'customer'`, `'seller'`, or `'admin'` |
| `wallet_balance` | `DECIMAL(10,2)` | `NOT NULL, DEFAULT 0.00` | Automated refund wallet balance *(Proposal addition)* |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Account creation timestamp |

---

### 2. `Sellers` Table
Stores shop details for users with `role = 'seller'`.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `seller_id` | `INT` | `PK, AUTO_INCREMENT` | Unique seller identifier |
| `user_id` | `INT` | `FK -> Users(user_id), UNIQUE` | Linked user account |
| `shop_name` | `VARCHAR(100)` | `NOT NULL` | Storefront name (e.g., TechHub BD) |
| `contact` | `VARCHAR(20)` | `NOT NULL` | Business contact number |

---

### 3. `Categories` Table
Stores top-level product categories.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `category_id` | `INT` | `PK, AUTO_INCREMENT` | Category identifier |
| `category_name` | `VARCHAR(100)` | `UNIQUE, NOT NULL` | e.g., Electronics, Fashion, Home, Groceries |

---

### 4. `Products` Table
Stores product catalog details and real-time inventory stock.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `product_id` | `INT` | `PK, AUTO_INCREMENT` | Product identifier |
| `seller_id` | `INT` | `FK -> Sellers(seller_id)` | Owning seller |
| `category_id` | `INT` | `FK -> Categories(category_id)` | Assigned category |
| `product_name` | `VARCHAR(150)` | `NOT NULL, INDEX` | Product title |
| `brand` | `VARCHAR(80)` | `NULL, INDEX` | Brand name (for Brand filter) *(Addition)* |
| `tags` | `TEXT` | `NULL` | Comma-separated tags for Smart Search *(Proposal addition)* |
| `description` | `TEXT` | `NOT NULL` | Detailed product description |
| `price` | `DECIMAL(10,2)` | `NOT NULL, CHECK(price >= 0)` | Unit price |
| `stock_quantity` | `INT` | `NOT NULL, CHECK(stock_quantity >= 0)` | Available stock (never drops below 0) |
| `image_url` | `VARCHAR(255)` | `NULL` | Product image path *(Addition)* |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Listing timestamp |

---

### 5. `Orders` Table
Stores customer order headers.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `order_id` | `INT` | `PK, AUTO_INCREMENT` | Order identifier |
| `user_id` | `INT` | `FK -> Users(user_id)` | Purchasing customer |
| `order_date` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Order placement timestamp |
| `total_amount` | `DECIMAL(10,2)` | `NOT NULL` | Total order amount |
| `shipping_address` | `VARCHAR(255)` | `NOT NULL` | Delivery address *(Addition)* |
| `order_status` | `VARCHAR(30)` | `NOT NULL, DEFAULT 'Pending'` | `Pending`, `Confirmed`, `Shipped`, `Delivered`, `Cancelled` |

---

### 6. `Order_Items` Table
Stores individual line items within an order.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `order_item_id` | `INT` | `PK, AUTO_INCREMENT` | Order item identifier |
| `order_id` | `INT` | `FK -> Orders(order_id)` | Parent order |
| `product_id` | `INT` | `FK -> Products(product_id)` | Purchased product |
| `quantity` | `INT` | `NOT NULL, CHECK(quantity > 0)` | Quantity ordered |
| `unit_price` | `DECIMAL(10,2)` | `NOT NULL` | Price per unit at time of purchase |

---

### 7. `Payments` Table
Stores payment transaction records (COD, Demo Card/bKash, or Wallet).
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `payment_id` | `INT` | `PK, AUTO_INCREMENT` | Payment identifier |
| `order_id` | `INT` | `FK -> Orders(order_id)` | Associated order |
| `payment_method` | `VARCHAR(30)` | `NOT NULL` | `COD`, `bKash_Demo`, `Card_Demo`, `Wallet` |
| `amount` | `DECIMAL(10,2)` | `NOT NULL` | Paid amount |
| `payment_status` | `VARCHAR(30)` | `NOT NULL` | `Pending`, `Paid`, `Failed`, `Refunded` |
| `transaction_id` | `VARCHAR(100)` | `UNIQUE, NOT NULL` | Unique transaction reference |

---

### 8. `Reviews` Table
Stores verified product reviews and automated spam/flagging metadata.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `review_id` | `INT` | `PK, AUTO_INCREMENT` | Review identifier |
| `user_id` | `INT` | `FK -> Users(user_id)` | Reviewer |
| `product_id` | `INT` | `FK -> Products(product_id)` | Reviewed product |
| `order_item_id` | `INT` | `FK -> Order_Items(order_item_id), UNIQUE` | Proof of delivered purchase *(1 review per purchase)* |
| `rating` | `INT` | `NOT NULL, CHECK(rating BETWEEN 1 AND 5)` | Rating from 1 to 5 |
| `comment` | `TEXT` | `NOT NULL` | Written feedback |
| `verified_purchase` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Displays `"Verified Purchase"` badge |
| `is_flagged` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Flagged by auto-detector or user report *(Proposal addition)* |
| `flag_reason` | `VARCHAR(255)` | `NULL` | Reason for flag (e.g., Duplicate text / Burst spam) |
| `moderation_status` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'approved'` | `'approved'`, `'flagged'`, or `'hidden'` |
| `review_date` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Submission timestamp |

---

### 9. `Returns` Table
Stores product return and refund requests.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `return_id` | `INT` | `PK, AUTO_INCREMENT` | Return identifier |
| `order_item_id` | `INT` | `FK -> Order_Items(order_item_id), UNIQUE` | Returned order item |
| `user_id` | `INT` | `FK -> Users(user_id)` | Requesting customer |
| `reason` | `TEXT` | `NOT NULL` | Reason for return |
| `return_status` | `VARCHAR(30)` | `NOT NULL, DEFAULT 'Request Submitted'` | `Request Submitted` → `Under Review` → `Approved` → `Return in Progress` → `Refund Processing` → `Completed` (or `Rejected`) |
| `refund_amount` | `DECIMAL(10,2)` | `NOT NULL` | Refundable amount |
| `request_date` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Submission timestamp |

---

### 10. `Return_Status_History` Table *(Supporting Table for Transparent Tracker)*
Logs every status transition with timestamps and notes for the customer-facing timeline.
| Field | Data Type | Constraint | Description |
|---|---|---|---|
| `history_id` | `INT` | `PK, AUTO_INCREMENT` | History entry identifier |
| `return_id` | `INT` | `FK -> Returns(return_id)` | Linked return request |
| `status` | `VARCHAR(30)` | `NOT NULL` | Status at this step |
| `note` | `VARCHAR(255)` | `NULL` | Admin/system note (e.g., "Pickup scheduled") |
| `changed_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Transition timestamp |

---

## 3. How This Schema Solves the 5 Core Problems
1. **Race Condition Prevention:** `Products.stock_quantity` enforces `CHECK >= 0`, and checkout executes an atomic transaction with a conditional update (`WHERE stock_quantity >= ordered_qty`).
2. **Fake Review Control:** `Reviews.order_item_id` is unique and only allowed when `Orders.order_status = 'Delivered'`. `is_flagged` and `moderation_status` isolate spam/duplicate patterns for admin review.
3. **Smart Search & Filtering:** Indexed `brand`, `tags`, `price`, and `category_id` enable fast multi-criteria filtering and tag-based fuzzy matching.
4. **Transparent Refund + Wallet:** `Returns` + `Return_Status_History` power the step-by-step tracker, and reaching `Completed` atomically credits `Users.wallet_balance`.
