import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding NextGen E-Commerce production database...");

  // Clear existing data in dependency order and reset PostgreSQL identity sequences
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Admin_Audit_Logs", "Seller_Payouts", "Support_Approvals", "Agent_Statuses", "Agent_Activities", "Ticket_Messages", "Wishlist_Items", "Support_Tickets", "Return_Status_History", "Returns", "Reviews", "Payments", "Order_Items", "Orders", "Product_Questions", "Product_Variants", "Vouchers", "Saved_Addresses", "Notifications", "Wallet_Transactions", "Products", "Categories", "Sellers", "Users" RESTART IDENTITY CASCADE;'
  );

  const passwordHash = await bcrypt.hash("password123", 10);

  const customer1 = await prisma.user.create({
    data: {
      name: "Md. Hussainur Rahman Hero",
      email: "customer@nextgen.bd",
      password: passwordHash,
      phone: "01711-000001",
      address: "Tejgaon, Dhaka 1208",
      role: "customer",
      wallet_balance: 500.0,
    },
  });

  const customer2 = await prisma.user.create({
    data: {
      name: "Umme Salma",
      email: "salma@nextgen.bd",
      password: passwordHash,
      phone: "01711-000002",
      address: "Banani, Dhaka 1213",
      role: "customer",
      wallet_balance: 0.0,
    },
  });

  const sellerUser1 = await prisma.user.create({
    data: {
      name: "Maksuduer Rahman Shrabon",
      email: "seller@nextgen.bd",
      password: passwordHash,
      phone: "01811-100001",
      address: "Multiplan Center, Elephant Road, Dhaka",
      role: "seller",
    },
  });

  const sellerUser2 = await prisma.user.create({
    data: {
      name: "Dipika Mondal",
      email: "fashion@nextgen.bd",
      password: passwordHash,
      phone: "01811-100002",
      address: "Dhanmondi 27, Dhaka",
      role: "seller",
    },
  });

  await prisma.user.create({
    data: {
      name: "System Administrator",
      email: "admin@nextgen.bd",
      password: passwordHash,
      phone: "01911-999999",
      address: "Southeast University Lab, Dhaka",
      role: "admin",
    },
  });

  const techHub = await prisma.seller.create({
    data: {
      user_id: sellerUser1.user_id,
      shop_name: "TechHub BD",
      contact: "01811-100001",
      description: "Official tech & gadget partner delivering genuine electronics across Bangladesh.",
      is_verified: true,
    },
  });

  const urbanStyle = await prisma.seller.create({
    data: {
      user_id: sellerUser2.user_id,
      shop_name: "UrbanStyle BD",
      contact: "01811-100002",
      description: "Curated fashion, lifestyle, and organic essentials from verified local brands.",
      is_verified: true,
    },
  });

  const catElectronics = await prisma.category.create({
    data: { category_name: "Electronics & Technology" },
  });
  const catFashion = await prisma.category.create({
    data: { category_name: "Fashion & Lifestyle" },
  });
  const catHome = await prisma.category.create({
    data: { category_name: "Home & Living" },
  });
  const catGroceries = await prisma.category.create({
    data: { category_name: "Groceries & Daily Essentials" },
  });

  const p1 = await prisma.product.create({
    data: {
      seller_id: techHub.seller_id,
      category_id: catElectronics.category_id,
      product_name: "Samsung Galaxy Buds2 Pro Wireless Earbuds",
      brand: "Samsung",
      tags: "earbuds, wireless, bluetooth, anc, audio, samsung, headphones",
      description:
        "24-bit Hi-Fi wireless earbuds with Intelligent Active Noise Cancellation, 360 Audio, and IPX7 water resistance.",
      price: 12500,
      flash_sale_price: 10990,
      is_flash_sale: true,
      stock_quantity: 1,
      image_url: "/api/product-image?title=Galaxy+Buds2+Pro&cat=Electronics&brand=Samsung",
    },
  });

  const p2 = await prisma.product.create({
    data: {
      seller_id: techHub.seller_id,
      category_id: catElectronics.category_id,
      product_name: "Apple Watch Series 9 GPS 41mm",
      brand: "Apple",
      tags: "smartwatch, apple, fitness, wearable, watch, health",
      description:
        "Always-On Retina display, S9 SiP chip, advanced health sensors, and crash detection.",
      price: 46500,
      flash_sale_price: 43900,
      is_flash_sale: true,
      stock_quantity: 8,
      image_url: "/api/product-image?title=Apple+Watch+S9&cat=Electronics&brand=Apple",
      variants: {
        create: [
          { sku: "AW-S9-MID", label: "Midnight Aluminum (41mm)", price_delta: 0, stock_quantity: 5 },
          { sku: "AW-S9-SLV", label: "Starlight Aluminum (45mm)", price_delta: 3000, stock_quantity: 3 },
        ],
      },
    },
  });

  const p3 = await prisma.product.create({
    data: {
      seller_id: techHub.seller_id,
      category_id: catElectronics.category_id,
      product_name: "Logitech MX Master 3S Wireless Mouse",
      brand: "Logitech",
      tags: "mouse, wireless, logitech, ergonomic, productivity, office",
      description:
        "8K DPI Darkfield sensor, quiet clicks, MagSpeed electromagnetic scrolling, and USB-C quick charge.",
      price: 10800,
      stock_quantity: 14,
      image_url: "/api/product-image?title=MX+Master+3S&cat=Electronics&brand=Logitech",
      variants: {
        create: [
          { sku: "MX-3S-GRP", label: "Graphite Black", price_delta: 0, stock_quantity: 9 },
          { sku: "MX-3S-PALE", label: "Pale Gray", price_delta: 200, stock_quantity: 5 },
        ],
      },
    },
  });

  const p4 = await prisma.product.create({
    data: {
      seller_id: techHub.seller_id,
      category_id: catElectronics.category_id,
      product_name: "Anker PowerCore 20000mAh Power Bank",
      brand: "Anker",
      tags: "powerbank, charger, fast-charge, usb-c, anker, portable",
      description:
        "High-capacity 20W USB-C Power Delivery portable charger for smartphones and tablets.",
      price: 3450,
      stock_quantity: 25,
      image_url: "/api/product-image?title=Anker+20000mAh&cat=Electronics&brand=Anker",
    },
  });

  await prisma.product.create({
    data: {
      seller_id: urbanStyle.seller_id,
      category_id: catFashion.category_id,
      product_name: "Aarong Taaga Cotton Casual Panjabi",
      brand: "Aarong",
      tags: "panjabi, cotton, menswear, traditional, eid, fashion",
      description:
        "Breathable 100% combed cotton Panjabi with minimalist collar detailing, ideal for all-day comfort.",
      price: 2450,
      stock_quantity: 18,
      image_url: "/api/product-image?title=Cotton+Panjabi&cat=Fashion&brand=Aarong",
      variants: {
        create: [
          { sku: "PNJ-M-NVY", label: "Size M — Navy", price_delta: 0, stock_quantity: 6 },
          { sku: "PNJ-L-NVY", label: "Size L — Navy", price_delta: 0, stock_quantity: 7 },
          { sku: "PNJ-XL-OLV", label: "Size XL — Olive", price_delta: 150, stock_quantity: 5 },
        ],
      },
    },
  });

  const p6 = await prisma.product.create({
    data: {
      seller_id: urbanStyle.seller_id,
      category_id: catFashion.category_id,
      product_name: "Apex Classic Leather Formal Loafers",
      brand: "Apex",
      tags: "shoes, leather, loafers, formal, footwear, men",
      description:
        "Genuine full-grain leather loafers with cushioned memory-foam insole and anti-slip rubber outsole.",
      price: 3890,
      stock_quantity: 10,
      image_url: "/api/product-image?title=Leather+Loafers&cat=Fashion&brand=Apex",
    },
  });

  await prisma.product.create({
    data: {
      seller_id: urbanStyle.seller_id,
      category_id: catFashion.category_id,
      product_name: "Casio Edifice Chronograph Stainless Watch",
      brand: "Casio",
      tags: "watch, analog, casio, chronograph, stainless, fashion",
      description:
        "Water-resistant 100M stainless steel chronograph watch with mineral glass and date display.",
      price: 11200,
      flash_sale_price: 9800,
      is_flash_sale: true,
      stock_quantity: 6,
      image_url: "/api/product-image?title=Casio+Edifice&cat=Fashion&brand=Casio",
    },
  });

  await prisma.product.create({
    data: {
      seller_id: techHub.seller_id,
      category_id: catHome.category_id,
      product_name: "Philips 1.7L Stainless Electric Kettle",
      brand: "Philips",
      tags: "kettle, kitchen, appliance, philips, boiling, home",
      description:
        "Fast-boil 2200W stainless steel electric kettle with auto shut-off and boil-dry protection.",
      price: 3200,
      stock_quantity: 15,
      image_url: "/api/product-image?title=Philips+Kettle&cat=Home&brand=Philips",
    },
  });

  const p9 = await prisma.product.create({
    data: {
      seller_id: techHub.seller_id,
      category_id: catHome.category_id,
      product_name: "Xiaomi Smart Desk Lamp Pro LED",
      brand: "Xiaomi",
      tags: "lamp, led, desk, xiaomi, study, lighting, smart",
      description:
        "Flicker-free adjustable color temperature LED desk lamp with app control and eye-care mode.",
      price: 4100,
      stock_quantity: 12,
      image_url: "/api/product-image?title=Smart+Desk+Lamp&cat=Home&brand=Xiaomi",
    },
  });

  await prisma.product.create({
    data: {
      seller_id: urbanStyle.seller_id,
      category_id: catHome.category_id,
      product_name: "Minimalist Ceramic Coffee Mug Set (4 Pcs)",
      brand: "ArtisanHome",
      tags: "mug, coffee, ceramic, kitchenware, cup, gift",
      description:
        "Matte-finish microwave-safe ceramic coffee mugs crafted for modern dining and office desks.",
      price: 1150,
      stock_quantity: 30,
      image_url: "/api/product-image?title=Ceramic+Mug+Set&cat=Home&brand=ArtisanHome",
    },
  });

  await prisma.product.create({
    data: {
      seller_id: urbanStyle.seller_id,
      category_id: catGroceries.category_id,
      product_name: "Kazi & Kazi Organic Green Tea (50 Bags)",
      brand: "Kazi & Kazi",
      tags: "tea, green-tea, organic, beverage, grocery, healthy",
      description:
        "USDA-certified 100% organic single-estate green tea grown in Panchagarh, Bangladesh.",
      price: 420,
      stock_quantity: 45,
      image_url: "/api/product-image?title=Organic+Green+Tea&cat=Groceries&brand=Kazi+%26+Kazi",
    },
  });

  await prisma.product.create({
    data: {
      seller_id: urbanStyle.seller_id,
      category_id: catGroceries.category_id,
      product_name: "Sundarbans Pure Raw Honey (500g Jar)",
      brand: "DeshiHarvest",
      tags: "honey, natural, raw, grocery, organic, sundarbans",
      description:
        "Unprocessed, lab-tested natural honey collected sustainably from the Sundarbans mangrove forest.",
      price: 780,
      stock_quantity: 22,
      image_url: "/api/product-image?title=Pure+Raw+Honey&cat=Groceries&brand=DeshiHarvest",
    },
  });

  // Saved Addresses
  await prisma.savedAddress.createMany({
    data: [
      {
        user_id: customer1.user_id,
        label: "Home",
        recipient_name: "Md. Hussainur Rahman Hero",
        phone: "01711-000001",
        address_line: "House 14, Road 3, Tejgaon",
        city: "Dhaka 1208",
        is_default: true,
      },
      {
        user_id: customer1.user_id,
        label: "University",
        recipient_name: "Md. Hussainur Rahman Hero",
        phone: "01711-000001",
        address_line: "Southeast University Permanent Campus, Tejgaon",
        city: "Dhaka 1208",
        is_default: false,
      },
    ],
  });

  // Vouchers
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.voucher.createMany({
    data: [
      {
        code: "NEXTGEN10",
        discount_type: "PERCENT",
        discount_value: 10,
        min_order_amount: 1000,
        max_uses: 100,
        expires_at: nextMonth,
      },
      {
        code: "WELCOME200",
        discount_type: "FIXED",
        discount_value: 200,
        min_order_amount: 1500,
        max_uses: 50,
        expires_at: nextMonth,
      },
    ],
  });

  // Sample Orders
  const order1 = await prisma.order.create({
    data: {
      user_id: customer1.user_id,
      total_amount: 14900,
      shipping_address: "House 14, Road 3, Tejgaon, Dhaka 1208",
      order_status: "Delivered",
      order_items: {
        create: [
          {
            product_id: p3.product_id,
            variant_label: "Graphite Black",
            quantity: 1,
            unit_price: 10800,
          },
          { product_id: p9.product_id, quantity: 1, unit_price: 4100 },
        ],
      },
      payments: {
        create: {
          payment_method: "bKash_Demo",
          amount: 14900,
          payment_status: "Paid",
          transaction_id: "TXN-DEMO-10001",
        },
      },
    },
    include: { order_items: true },
  });

  const order2 = await prisma.order.create({
    data: {
      user_id: customer2.user_id,
      total_amount: 3890,
      shipping_address: "Banani, Dhaka 1213",
      order_status: "Delivered",
      order_items: {
        create: [{ product_id: p6.product_id, quantity: 1, unit_price: 3890 }],
      },
      payments: {
        create: {
          payment_method: "Card_Demo",
          amount: 3890,
          payment_status: "Paid",
          transaction_id: "TXN-DEMO-10002",
        },
      },
    },
    include: { order_items: true },
  });

  // Verified Reviews
  await prisma.review.create({
    data: {
      user_id: customer1.user_id,
      product_id: p3.product_id,
      order_item_id: order1.order_items[0].order_item_id,
      rating: 5,
      comment: "Genuine Logitech MX Master 3S! Scroll wheel is super smooth and battery lasts weeks.",
      verified_purchase: true,
      is_flagged: false,
      moderation_status: "approved",
    },
  });

  await prisma.review.create({
    data: {
      user_id: customer2.user_id,
      product_id: p6.product_id,
      order_item_id: order2.order_items[0].order_item_id,
      rating: 2,
      comment: "Best product buy now best product buy now 100% discount link!",
      verified_purchase: true,
      is_flagged: true,
      flag_reason: "Automated Flag: Repetitive promotional text pattern detected",
      moderation_status: "flagged",
    },
  });

  // Customer Q&A
  await prisma.productQuestion.create({
    data: {
      product_id: p1.product_id,
      user_id: customer1.user_id,
      question: "Does it come with official Samsung Bangladesh warranty?",
      answer: "Yes, TechHub BD provides a 1-year official replacement warranty card inside the box.",
      answered_by_seller_id: techHub.seller_id,
      answered_at: new Date(),
    },
  });

  // Return Request
  const returnReq = await prisma.returnRequest.create({
    data: {
      order_item_id: order1.order_items[1].order_item_id,
      user_id: customer1.user_id,
      reason: "Desk lamp adapter has minor loose contact when plugged in.",
      return_status: "Return in Progress",
      refund_amount: 4100,
    },
  });

  await prisma.returnStatusHistory.createMany({
    data: [
      {
        return_id: returnReq.return_id,
        status: "Request Submitted",
        note: "Customer submitted return request with issue description.",
      },
      {
        return_id: returnReq.return_id,
        status: "Under Review",
        note: "Support team verified order eligibility and photos.",
      },
      {
        return_id: returnReq.return_id,
        status: "Approved",
        note: "Return approved for full wallet refund of BDT 4,100.",
      },
      {
        return_id: returnReq.return_id,
        status: "Return in Progress",
        note: "Courier rider picked up the parcel from Tejgaon hub.",
      },
    ],
  });

  // Wallet Transaction Ledger & Notification
  await prisma.walletTransaction.create({
    data: {
      user_id: customer1.user_id,
      type: "CREDIT",
      amount: 500,
      description: "Promotional signup bonus credited to NextGen Wallet",
    },
  });

  await prisma.notification.create({
    data: {
      user_id: customer1.user_id,
      title: "Return #1 Picked Up",
      message: "Your Xiaomi Smart Desk Lamp return parcel is in progress.",
      link: "/orders",
    },
  });

  const supportLead1 = await prisma.user.create({
    data: {
      name: "Farhana Rahman (Support Lead)",
      email: "support.lead@nextgen.bd",
      password: passwordHash,
      phone: "01911-000001",
      role: "support_lead",
    },
  });

  const supportAgent1 = await prisma.user.create({
    data: {
      name: "Karim Ahmed",
      email: "karim.support@nextgen.bd",
      password: passwordHash,
      phone: "01911-000002",
      role: "support_agent",
    },
  });

  const supportAgent2 = await prisma.user.create({
    data: {
      name: "Nadia Islam",
      email: "nadia.support@nextgen.bd",
      password: passwordHash,
      phone: "01911-000003",
      role: "support_agent",
    },
  });

  await prisma.agentStatus.createMany({
    data: [
      { agent_id: supportLead1.user_id, status: "ONLINE" },
      { agent_id: supportAgent1.user_id, status: "ONLINE" },
      { agent_id: supportAgent2.user_id, status: "AWAY" },
    ],
  });

  const ticket1 = await prisma.supportTicket.create({
    data: {
      user_id: customer1.user_id,
      requester_type: "customer",
      order_id: order1.order_id,
      assigned_to: supportAgent1.user_id,
      category: "ORDER",
      priority: "NORMAL",
      subject: "Question about warranty card for Desk Lamp",
      message: "Hi support, does the Xiaomi Smart Desk Lamp include a 6-month replacement warranty?",
      status: "WAITING_ON_CUSTOMER",
      admin_reply: "Hello! Yes, TechHub BD provides a 6-month official replacement warranty.",
      first_response_at: new Date(),
    },
  });

  await prisma.ticketMessage.createMany({
    data: [
      {
        ticket_id: ticket1.ticket_id,
        sender_id: customer1.user_id,
        sender_role: "customer",
        body: "Hi support, does the Xiaomi Smart Desk Lamp include a 6-month replacement warranty?",
        is_internal: false,
      },
      {
        ticket_id: ticket1.ticket_id,
        sender_id: supportAgent1.user_id,
        sender_role: "support_agent",
        body: "Checked with TechHub BD warranty policy — 6 months replacement covered.",
        is_internal: true,
      },
      {
        ticket_id: ticket1.ticket_id,
        sender_id: supportAgent1.user_id,
        sender_role: "support_agent",
        body: "Hello! Yes, TechHub BD provides a 6-month official replacement warranty.",
        is_internal: false,
      },
    ],
  });

  const ticket2 = await prisma.supportTicket.create({
    data: {
      user_id: sellerUser1.user_id,
      requester_type: "seller",
      category: "SELLER_PAYOUT",
      priority: "HIGH",
      subject: "Monthly payout schedule inquiry",
      message: "Hello team, when will this week's settled orders be available for payout?",
      status: "OPEN",
    },
  });

  await prisma.ticketMessage.create({
    data: {
      ticket_id: ticket2.ticket_id,
      sender_id: sellerUser1.user_id,
      sender_role: "seller",
      body: "Hello team, when will this week's settled orders be available for payout?",
      is_internal: false,
    },
  });

  await prisma.agentActivity.createMany({
    data: [
      {
        agent_id: supportAgent1.user_id,
        action: "CLAIMED",
        ticket_id: ticket1.ticket_id,
      },
      {
        agent_id: supportAgent1.user_id,
        action: "REPLIED",
        ticket_id: ticket1.ticket_id,
      },
    ],
  });

  await prisma.wishlistItem.create({
    data: {
      user_id: customer1.user_id,
      product_id: p2.product_id,
    },
  });

  console.log("Production seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
