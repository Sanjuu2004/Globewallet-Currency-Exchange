import { v } from "convex/values";
import { query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { paginationOptsValidator } from "convex/server";

// Get transaction history with pagination
export const getTransactionHistory = query({
  args: {
    paginationOpts: paginationOptsValidator,
    type: v.optional(v.union(v.literal("deposit"), v.literal("exchange"), v.literal("payment"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { page: [], isDone: true, continueCursor: null };
    }

    let query = ctx.db.query("transactions").withIndex("by_user_id", (q) => q.eq("userId", userId));

    if (args.type) {
      query = ctx.db.query("transactions").withIndex("by_user_and_type", (q) => 
        q.eq("userId", userId).eq("type", args.type!)
      );
    }

    const result = await query.order("desc").paginate(args.paginationOpts);

    // Enrich transactions with additional info
    const enrichedTransactions = await Promise.all(
      result.page.map(async (transaction) => {
        let recipientName = null;
        if (transaction.recipientId) {
          const recipientProfile = await ctx.db
            .query("userProfiles")
            .withIndex("by_user_id", (q) => q.eq("userId", transaction.recipientId!))
            .unique();
          recipientName = recipientProfile?.name || "Unknown";
        }

        return {
          ...transaction,
          recipientName,
        };
      })
    );

    return {
      page: enrichedTransactions,
      isDone: result.isDone,
      continueCursor: result.continueCursor,
    };
  },
});

// Get transaction statistics
export const getTransactionStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const transactions = await ctx.db
      .query("transactions")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .collect();

    const stats = {
      totalTransactions: transactions.length,
      totalDeposits: 0,
      totalExchanges: 0,
      totalPayments: 0,
      totalFeesPaid: 0,
      recentActivity: [] as any[],
    };

    transactions.forEach(tx => {
      stats.totalFeesPaid += tx.fee;
      
      switch (tx.type) {
        case "deposit":
          stats.totalDeposits++;
          break;
        case "exchange":
          stats.totalExchanges++;
          break;
        case "payment":
          stats.totalPayments++;
          break;
      }
    });

    // Get recent activity (last 10 transactions)
    stats.recentActivity = transactions
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 10)
      .map(tx => ({
        type: tx.type,
        amount: tx.toAmount,
        currency: tx.toCurrency,
        timestamp: tx.timestamp,
        description: tx.description,
      }));

    return stats;
  },
});
