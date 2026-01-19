import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create QR payment request
export const createPaymentRequest = mutation({
  args: {
    amount: v.number(),
    currency: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    if (args.amount <= 0) {
      throw new Error("Amount must be positive");
    }

    // Generate unique QR code
    const qrCode = generateQRCode();
    const expiresAt = Date.now() + (15 * 60 * 1000); // 15 minutes

    const requestId = await ctx.db.insert("paymentRequests", {
      requesterId: userId,
      amount: args.amount,
      currency: args.currency,
      description: args.description,
      qrCode,
      status: "pending",
      expiresAt,
      createdAt: Date.now(),
    });

    return { requestId, qrCode };
  },
});

// Get payment request by QR code
export const getPaymentRequest = query({
  args: {
    qrCode: v.string(),
  },
  handler: async (ctx, args) => {
    const request = await ctx.db
      .query("paymentRequests")
      .withIndex("by_qr_code", (q) => q.eq("qrCode", args.qrCode))
      .unique();

    if (!request) {
      return null;
    }

    // Check if expired
    if (Date.now() > request.expiresAt) {
      return { ...request, status: "expired" as const };
    }

    // Get requester info
    const requester = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", request.requesterId))
      .unique();

    return {
      ...request,
      requesterName: requester?.name || "Unknown",
    };
  },
});

// Process QR payment
export const processQRPayment = mutation({
  args: {
    qrCode: v.string(),
    transactionPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Verify transaction password
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      throw new Error("Profile not found");
    }

    const isValidPassword = await verifyPassword(args.transactionPassword, profile.transactionPasswordHash);
    if (!isValidPassword) {
      throw new Error("Invalid transaction password");
    }

    // Get payment request
    const request = await ctx.db
      .query("paymentRequests")
      .withIndex("by_qr_code", (q) => q.eq("qrCode", args.qrCode))
      .unique();

    if (!request) {
      throw new Error("Payment request not found");
    }

    if (request.status !== "pending") {
      throw new Error("Payment request is no longer valid");
    }

    if (Date.now() > request.expiresAt) {
      throw new Error("Payment request has expired");
    }

    if (request.requesterId === userId) {
      throw new Error("Cannot pay yourself");
    }

    return await processPaymentTransaction(ctx, {
      payerId: userId,
      recipientId: request.requesterId,
      amount: request.amount,
      currency: request.currency,
      description: request.description,
      paymentMethod: "qr",
      qrCodeId: args.qrCode,
      requestId: request._id,
    });
  },
});

// Process manual payment
export const processManualPayment = mutation({
  args: {
    recipientIdentifier: v.string(),
    amount: v.number(),
    currency: v.string(),
    description: v.string(),
    transactionPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    if (args.amount <= 0) {
      throw new Error("Amount must be positive");
    }

    // Verify transaction password
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      throw new Error("Profile not found");
    }

    const isValidPassword = await verifyPassword(args.transactionPassword, profile.transactionPasswordHash);
    if (!isValidPassword) {
      throw new Error("Invalid transaction password");
    }

    // Find recipient by identifier
    const recipient = await findRecipientByIdentifier(ctx, args.recipientIdentifier);
    if (!recipient) {
      throw new Error("Recipient not found");
    }

    if (recipient.userId === userId) {
      throw new Error("Cannot send money to yourself");
    }

    return await processPaymentTransaction(ctx, {
      payerId: userId,
      recipientId: recipient.userId,
      amount: args.amount,
      currency: args.currency,
      description: args.description,
      paymentMethod: "manual",
      recipientIdentifier: args.recipientIdentifier,
    });
  },
});

// Helper function to process payment transaction
async function processPaymentTransaction(ctx: any, params: {
  payerId: string;
  recipientId: string;
  amount: number;
  currency: string;
  description: string;
  paymentMethod: "qr" | "manual";
  qrCodeId?: string;
  recipientIdentifier?: string;
  requestId?: string;
}) {
  const {
    payerId,
    recipientId,
    amount,
    currency,
    description,
    paymentMethod,
    qrCodeId,
    recipientIdentifier,
    requestId,
  } = params;

  // Check payer's wallet balance
  const payerWallet = await ctx.db
    .query("wallets")
    .withIndex("by_user_and_currency", (q: any) => 
      q.eq("userId", payerId).eq("currency", currency)
    )
    .unique();

  // Calculate fee based on amount and currency
  const feePercentage = calculateFeePercentage(amount, currency);
  const fee = amount * (feePercentage / 100);
  const totalAmount = amount + fee;

  if (!payerWallet || payerWallet.balance < totalAmount) {
    throw new Error("Insufficient funds");
  }

  // Update payer's wallet
  await ctx.db.patch(payerWallet._id, {
    balance: payerWallet.balance - totalAmount,
    lastUpdated: Date.now(),
  });

  // Update or create recipient's wallet
  let recipientWallet = await ctx.db
    .query("wallets")
    .withIndex("by_user_and_currency", (q: any) => 
      q.eq("userId", recipientId).eq("currency", currency)
    )
    .unique();

  if (!recipientWallet) {
    await ctx.db.insert("wallets", {
      userId: recipientId,
      currency: currency,
      balance: amount,
      lastUpdated: Date.now(),
    });
  } else {
    await ctx.db.patch(recipientWallet._id, {
      balance: recipientWallet.balance + amount,
      lastUpdated: Date.now(),
    });
  }

  // Mark QR payment request as paid if applicable
  if (requestId) {
    await ctx.db.patch(requestId, {
      status: "paid",
    });
  }

  // Get recipient name
  const recipientProfile = await ctx.db
    .query("userProfiles")
    .withIndex("by_user_id", (q: any) => q.eq("userId", recipientId))
    .unique();

  const recipientName = recipientProfile?.name || "Unknown";

  // Record transaction for payer
  await ctx.db.insert("transactions", {
    userId: payerId,
    type: "payment",
    paymentMethod,
    toCurrency: currency,
    toAmount: amount,
    fee,
    feePercentage,
    status: "completed",
    description: `Payment to ${recipientName}: ${description}`,
    recipientId: recipientId,
    recipientIdentifier: recipientIdentifier,
    qrCodeId: qrCodeId,
    timestamp: Date.now(),
  });

  // Record transaction for recipient
  await ctx.db.insert("transactions", {
    userId: recipientId,
    type: "payment",
    paymentMethod,
    toCurrency: currency,
    toAmount: amount,
    fee: 0,
    feePercentage: 0,
    status: "completed",
    description: `Payment received: ${description}`,
    recipientId: payerId,
    recipientIdentifier: recipientIdentifier,
    qrCodeId: qrCodeId,
    timestamp: Date.now(),
  });

  return { 
    success: true, 
    amount: amount,
    fee,
    totalPaid: totalAmount,
    recipientName,
  };
}

// Find recipient by identifier
async function findRecipientByIdentifier(ctx: any, identifier: string) {
  const cleanIdentifier = identifier.trim();

  // Try GlobeWallet ID first
  let profile = await ctx.db
    .query("userProfiles")
    .withIndex("by_globe_wallet_id", (q: any) => q.eq("globeWalletId", cleanIdentifier))
    .unique();

  // Try phone number if not found
  if (!profile && cleanIdentifier.match(/^\+?[\d\s\-\(\)]+$/)) {
    profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_phone_number", (q: any) => q.eq("phoneNumber", cleanIdentifier))
      .unique();
  }

  // Try account number if not found
  if (!profile && cleanIdentifier.match(/^\d{10,12}$/)) {
    profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_account_number", (q: any) => q.eq("accountNumber", cleanIdentifier))
      .unique();
  }

  return profile;
}

// Calculate dynamic fee percentage
function calculateFeePercentage(amount: number, currency: string): number {
  let baseFee = 0.5; // Base 0.5%

  // Higher fees for larger amounts
  if (amount > 1000) baseFee += 0.5;
  if (amount > 5000) baseFee += 0.5;
  if (amount > 10000) baseFee += 0.5;

  // Currency-specific fees
  const currencyMultipliers: Record<string, number> = {
    USD: 1.0,
    EUR: 1.1,
    GBP: 1.2,
    JPY: 0.8,
    CAD: 0.9,
    AUD: 0.9,
  };

  const multiplier = currencyMultipliers[currency] || 1.0;
  return Math.min(baseFee * multiplier, 2.0); // Cap at 2%
}

// Generate unique QR code
function generateQRCode(): string {
  return 'QR_' + Math.random().toString(36).substr(2, 9).toUpperCase();
}

// Simple password verification
async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "salt");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const passwordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return passwordHash === hash;
}
