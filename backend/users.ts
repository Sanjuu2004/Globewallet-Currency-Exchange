import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create user profile with transaction password and GlobeWallet ID
export const createProfile = mutation({
  args: {
    name: v.string(),
    phoneNumber: v.optional(v.string()),
    transactionPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if profile already exists
    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (existingProfile) {
      throw new Error("Profile already exists");
    }

    // Generate unique GlobeWallet ID
    const globeWalletId = await generateUniqueGlobeWalletId(ctx);
    
    // Generate account number
    const accountNumber = generateAccountNumber();

    // Hash transaction password (in production, use proper bcrypt)
    const transactionPasswordHash = await hashPassword(args.transactionPassword);

    // Create profile
    const profileId = await ctx.db.insert("userProfiles", {
      userId,
      name: args.name,
      globeWalletId,
      phoneNumber: args.phoneNumber,
      accountNumber,
      transactionPasswordHash,
      createdAt: Date.now(),
      isActive: true,
    });

    // Initialize default wallet with USD
    await ctx.db.insert("wallets", {
      userId,
      currency: "USD",
      balance: 0,
      lastUpdated: Date.now(),
    });

    return { profileId, globeWalletId, accountNumber };
  },
});

// Get user profile
export const getProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      return null;
    }

    return {
      id: profile._id,
      name: profile.name,
      globeWalletId: profile.globeWalletId || "Not Set",
      phoneNumber: profile.phoneNumber,
      accountNumber: profile.accountNumber,
      createdAt: profile.createdAt,
      isActive: profile.isActive,
    };
  },
});

// Find user by identifier (GlobeWallet ID, phone number, or account number)
export const findUserByIdentifier = query({
  args: {
    identifier: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const identifier = args.identifier.trim();

    // Try GlobeWallet ID first
    let profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_globe_wallet_id", (q) => q.eq("globeWalletId", identifier))
      .unique();

    // Try phone number if not found
    if (!profile && identifier.match(/^\+?[\d\s\-\(\)]+$/)) {
      profile = await ctx.db
        .query("userProfiles")
        .withIndex("by_phone_number", (q) => q.eq("phoneNumber", identifier))
        .unique();
    }

    // Try account number if not found
    if (!profile && identifier.match(/^\d{10,12}$/)) {
      profile = await ctx.db
        .query("userProfiles")
        .withIndex("by_account_number", (q) => q.eq("accountNumber", identifier))
        .unique();
    }

    if (!profile) {
      return null;
    }

    // Don't return self
    if (profile.userId === userId) {
      return null;
    }

    return {
      id: profile._id,
      userId: profile.userId,
      name: profile.name,
      globeWalletId: profile.globeWalletId || "Not Set",
    };
  },
});

// Verify transaction password
export const verifyTransactionPassword = mutation({
  args: {
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      throw new Error("Profile not found");
    }

    const isValid = await verifyPassword(args.password, profile.transactionPasswordHash);
    return isValid;
  },
});

// Generate unique GlobeWallet ID
async function generateUniqueGlobeWalletId(ctx: any): Promise<string> {
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    const id = "GW" + Math.random().toString(36).substr(2, 8).toUpperCase();
    
    const existing = await ctx.db
      .query("userProfiles")
      .withIndex("by_globe_wallet_id", (q: any) => q.eq("globeWalletId", id))
      .unique();

    if (!existing) {
      return id;
    }
    
    attempts++;
  }

  throw new Error("Failed to generate unique GlobeWallet ID");
}

// Generate account number
function generateAccountNumber(): string {
  return "4" + Math.random().toString().substr(2, 11);
}

// Simple password hashing (use bcrypt in production)
async function hashPassword(password: string): Promise<string> {
  // This is a simplified hash - use proper bcrypt in production
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "salt");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
}
