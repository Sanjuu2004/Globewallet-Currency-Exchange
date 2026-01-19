import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface Wallet {
  currency: string;
  balance: number;
  lastUpdated: number;
}

interface WalletOverviewProps {
  wallets: Wallet[];
}

export function WalletOverview({ wallets }: WalletOverviewProps) {
  const stats = useQuery(api.transactions.getTransactionStats);
  const profile = useQuery(api.users.getProfile);

  const currencySymbols: Record<string, string> = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    JPY: "¥",
    CAD: "C$",
    AUD: "A$",
  };

  const currencyFlags: Record<string, string> = {
    USD: "🇺🇸",
    EUR: "🇪🇺",
    GBP: "🇬🇧",
    JPY: "🇯🇵",
    CAD: "🇨🇦",
    AUD: "🇦🇺",
  };

  const totalValueUSD = wallets.reduce((total, wallet) => {
    // Simple conversion to USD for display (in production, use real rates)
    const usdRates: Record<string, number> = {
      USD: 1,
      EUR: 1.18,
      GBP: 1.37,
      JPY: 0.009,
      CAD: 0.80,
      AUD: 0.74,
    };
    return total + (wallet.balance * (usdRates[wallet.currency] || 1));
  }, 0);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  return (
    <div className="space-y-8">
      {/* Account Information */}
      {profile && (
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">Account Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">GlobeWallet ID</label>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="font-mono text-lg font-bold text-blue-600">
                    {profile.globeWalletId === "Not Set" ? "Not Set - Please recreate profile" : profile.globeWalletId}
                  </span>
                  {profile.globeWalletId !== "Not Set" && (
                    <button
                      onClick={() => copyToClipboard(profile.globeWalletId, "GlobeWallet ID")}
                      className="text-blue-600 hover:text-blue-700 p-1"
                      title="Copy GlobeWallet ID"
                    >
                      📋
                    </button>
                  )}
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Account Number</label>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="font-mono text-lg font-bold text-gray-900">
                    {profile.accountNumber || "Not Set"}
                  </span>
                  {profile.accountNumber && (
                    <button
                      onClick={() => copyToClipboard(profile.accountNumber!, "Account Number")}
                      className="text-blue-600 hover:text-blue-700 p-1"
                      title="Copy Account Number"
                    >
                      📋
                    </button>
                  )}
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              {profile.phoneNumber && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Phone Number</label>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="font-mono text-lg font-bold text-gray-900">{profile.phoneNumber}</span>
                    <button
                      onClick={() => copyToClipboard(profile.phoneNumber!, "Phone Number")}
                      className="text-blue-600 hover:text-blue-700 p-1"
                      title="Copy Phone Number"
                    >
                      📋
                    </button>
                  </div>
                </div>
              )}
              
              <div>
                <label className="text-sm font-medium text-gray-500">Member Since</label>
                <p className="text-lg font-bold text-gray-900 mt-1">
                  {new Date(profile.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>💡 Tip:</strong> Share your GlobeWallet ID, Account Number, or Phone Number with others so they can send you money easily!
            </p>
          </div>
        </div>
      )}

      {/* Total Portfolio Value */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white">
        <div className="text-center">
          <p className="text-blue-100 text-lg">Total Portfolio Value</p>
          <p className="text-4xl font-bold mt-2">${totalValueUSD.toFixed(2)}</p>
          <p className="text-blue-100 mt-2">Across {wallets.length} currencies</p>
        </div>
      </div>

      {/* Currency Wallets */}
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-6">Your Wallets</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wallets.map((wallet) => (
            <div
              key={wallet.currency}
              className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{currencyFlags[wallet.currency]}</span>
                  <div>
                    <p className="font-semibold text-gray-900">{wallet.currency}</p>
                    <p className="text-sm text-gray-500">
                      Updated {new Date(wallet.lastUpdated).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">
                  {currencySymbols[wallet.currency]}{wallet.balance.toFixed(2)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Stats */}
      {stats && (
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">Quick Stats</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600">{stats.totalTransactions}</p>
              <p className="text-gray-600 text-sm">Total Transactions</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{stats.totalDeposits}</p>
              <p className="text-gray-600 text-sm">Deposits</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-purple-600">{stats.totalExchanges}</p>
              <p className="text-gray-600 text-sm">Exchanges</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-orange-600">{stats.totalPayments}</p>
              <p className="text-gray-600 text-sm">Payments</p>
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      {stats && stats.recentActivity.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">Recent Activity</h3>
          <div className="space-y-4">
            {stats.recentActivity.slice(0, 5).map((activity, index) => (
              <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    activity.type === "deposit" ? "bg-green-100" :
                    activity.type === "exchange" ? "bg-blue-100" : "bg-purple-100"
                  }`}>
                    <span className="text-lg">
                      {activity.type === "deposit" ? "💰" :
                       activity.type === "exchange" ? "🔄" : "💸"}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 capitalize">{activity.type}</p>
                    <p className="text-sm text-gray-500">{activity.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">
                    {activity.amount.toFixed(2)} {activity.currency}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(activity.timestamp).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
