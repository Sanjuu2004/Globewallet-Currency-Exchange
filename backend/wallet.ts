import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Get all wallet balances for user
export const getWallets = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const wallets = await ctx.db
      .query("wallets")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .collect();

    return wallets.map(wallet => ({
      currency: wallet.currency,
      balance: wallet.balance,
      lastUpdated: wallet.lastUpdated,
    }));
  },
});

// Deposit funds
export const deposit = mutation({
  args: {
    currency: v.string(),
    amount: v.number(),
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

    // Get or create wallet for currency
    let wallet = await ctx.db
      .query("wallets")
      .withIndex("by_user_and_currency", (q) => 
        q.eq("userId", userId).eq("currency", args.currency)
      )
      .unique();

    if (!wallet) {
      // Create new wallet for this currency
      await ctx.db.insert("wallets", {
        userId,
        currency: args.currency,
        balance: args.amount,
        lastUpdated: Date.now(),
      });
    } else {
      // Update existing wallet
      await ctx.db.patch(wallet._id, {
        balance: wallet.balance + args.amount,
        lastUpdated: Date.now(),
      });
    }

    // Record transaction
    await ctx.db.insert("transactions", {
      userId,
      type: "deposit",
      toCurrency: args.currency,
      toAmount: args.amount,
      fee: 0,
      feePercentage: 0,
      status: "completed",
      description: `Deposit ${args.amount} ${args.currency}`,
      timestamp: Date.now(),
    });

    return { success: true };
  },
});

// Exchange currency
export const exchange = mutation({
  args: {
    fromCurrency: v.string(),
    toCurrency: v.string(),
    amount: v.number(),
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

    // Get source wallet
    const fromWallet = await ctx.db
      .query("wallets")
      .withIndex("by_user_and_currency", (q) => 
        q.eq("userId", userId).eq("currency", args.fromCurrency)
      )
      .unique();

    if (!fromWallet || fromWallet.balance < args.amount) {
      throw new Error("Insufficient funds");
    }

    // Get exchange rate
    const exchangeRate = await getExchangeRate(ctx, args.fromCurrency, args.toCurrency);
    const convertedAmount = args.amount * exchangeRate;
    
    // Calculate fee (1% for currency exchange)
    const feePercentage = 1.0;
    const fee = convertedAmount * (feePercentage / 100);
    const finalAmount = convertedAmount - fee;

    // Update source wallet
    await ctx.db.patch(fromWallet._id, {
      balance: fromWallet.balance - args.amount,
      lastUpdated: Date.now(),
    });

    // Get or create target wallet
    let toWallet = await ctx.db
      .query("wallets")
      .withIndex("by_user_and_currency", (q) => 
        q.eq("userId", userId).eq("currency", args.toCurrency)
      )
      .unique();

    if (!toWallet) {
      await ctx.db.insert("wallets", {
        userId,
        currency: args.toCurrency,
        balance: finalAmount,
        lastUpdated: Date.now(),
      });
    } else {
      await ctx.db.patch(toWallet._id, {
        balance: toWallet.balance + finalAmount,
        lastUpdated: Date.now(),
      });
    }

    // Record transaction
    await ctx.db.insert("transactions", {
      userId,
      type: "exchange",
      fromCurrency: args.fromCurrency,
      toCurrency: args.toCurrency,
      fromAmount: args.amount,
      toAmount: finalAmount,
      exchangeRate,
      fee,
      feePercentage,
      status: "completed",
      description: `Exchange ${args.amount} ${args.fromCurrency} to ${finalAmount.toFixed(2)} ${args.toCurrency}`,
      timestamp: Date.now(),
    });

    return { 
      success: true, 
      convertedAmount: finalAmount,
      fee,
      exchangeRate 
    };
  },
});

// Get exchange rate
async function getExchangeRate(ctx: any, fromCurrency: string, toCurrency: string): Promise<number> {
  if (fromCurrency === toCurrency) return 1;

  // Try to get cached rate
  const cachedRate = await ctx.db
    .query("exchangeRates")
    .withIndex("by_currencies", (q: any) => 
      q.eq("baseCurrency", fromCurrency).eq("targetCurrency", toCurrency)
    )
    .first();

  const now = Date.now();
  const oneHour = 60 * 60 * 1000;

  if (cachedRate && (now - cachedRate.lastUpdated) < oneHour) {
    return cachedRate.rate;
  }

  // Simulated exchange rates (in production, use real API)
  const rates: Record<string, Record<string, number>> = {
    USD: { EUR: 0.85, GBP: 0.73, JPY: 110, CAD: 1.25, AUD: 1.35 },
    EUR: { USD: 1.18, GBP: 0.86, JPY: 129, CAD: 1.47, AUD: 1.59 },
    GBP: { USD: 1.37, EUR: 1.16, JPY: 150, CAD: 1.71, AUD: 1.85 },
    JPY: { USD: 0.009, EUR: 0.0078, GBP: 0.0067, CAD: 0.011, AUD: 0.012 },
    CAD: { USD: 0.80, EUR: 0.68, GBP: 0.58, JPY: 88, AUD: 1.08 },
    AUD: { USD: 0.74, EUR: 0.63, GBP: 0.54, JPY: 81, CAD: 0.93 },
  };

  const rate = rates[fromCurrency]?.[toCurrency] || 1;

  // Cache the rate
  if (cachedRate) {
    await ctx.db.patch(cachedRate._id, {
      rate,
      lastUpdated: now,
    });
  } else {
    await ctx.db.insert("exchangeRates", {
      baseCurrency: fromCurrency,
      targetCurrency: toCurrency,
      rate,
      lastUpdated: now,
    });
  }

  return rate;
}

// Simple password verification (same as in users.ts)
async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "salt");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const passwordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return passwordHash === hash;
}
