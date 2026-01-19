import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // Extended user profile with transaction password and GlobeWallet ID
  userProfiles: defineTable({
    userId: v.id("users"),
    name: v.string(),
    globeWalletId: v.optional(v.string()), // Unique GlobeWallet ID for payments
    phoneNumber: v.optional(v.string()),
    accountNumber: v.optional(v.string()),
    transactionPasswordHash: v.string(),
    createdAt: v.number(),
    isActive: v.boolean(),
  }).index("by_user_id", ["userId"])
    .index("by_globe_wallet_id", ["globeWalletId"])
    .index("by_phone_number", ["phoneNumber"])
    .index("by_account_number", ["accountNumber"]),

  // Wallet balances for different currencies
  wallets: defineTable({
    userId: v.id("users"),
    currency: v.string(), // USD, EUR, GBP, JPY, etc.
    balance: v.number(),
    lastUpdated: v.number(),
  }).index("by_user_id", ["userId"])
    .index("by_user_and_currency", ["userId", "currency"]),

  // Transaction records
  transactions: defineTable({
    userId: v.id("users"),
    type: v.union(v.literal("deposit"), v.literal("exchange"), v.literal("payment")),
    paymentMethod: v.optional(v.union(v.literal("qr"), v.literal("manual"))),
    fromCurrency: v.optional(v.string()),
    toCurrency: v.string(),
    fromAmount: v.optional(v.number()),
    toAmount: v.number(),
    exchangeRate: v.optional(v.number()),
    fee: v.number(),
    feePercentage: v.number(),
    status: v.union(v.literal("pending"), v.literal("completed"), v.literal("failed")),
    description: v.string(),
    recipientId: v.optional(v.id("users")),
    recipientIdentifier: v.optional(v.string()), // GlobeWallet ID, phone, or account number
    qrCodeId: v.optional(v.string()),
    timestamp: v.number(),
  }).index("by_user_id", ["userId"])
    .index("by_user_and_type", ["userId", "type"])
    .index("by_timestamp", ["timestamp"]),

  // Exchange rates cache
  exchangeRates: defineTable({
    baseCurrency: v.string(),
    targetCurrency: v.string(),
    rate: v.number(),
    lastUpdated: v.number(),
  }).index("by_currencies", ["baseCurrency", "targetCurrency"]),

  // QR payment requests
  paymentRequests: defineTable({
    requesterId: v.id("users"),
    amount: v.number(),
    currency: v.string(),
    description: v.string(),
    qrCode: v.string(),
    status: v.union(v.literal("pending"), v.literal("paid"), v.literal("expired")),
    expiresAt: v.number(),
    createdAt: v.number(),
  }).index("by_requester", ["requesterId"])
    .index("by_qr_code", ["qrCode"])
    .index("by_status", ["status"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
