import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { WalletOverview } from "./WalletOverview";
import { DepositForm } from "./DepositForm";
import { ExchangeForm } from "./ExchangeForm";
import { PaymentHub } from "./PaymentHub";
import { TransactionHistory } from "./TransactionHistory";
import { PaymentRequest } from "./PaymentRequest";

type TabType = "overview" | "deposit" | "exchange" | "pay" | "request" | "history";

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const profile = useQuery(api.users.getProfile);
  const wallets = useQuery(api.wallet.getWallets);

  const tabs = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "deposit", label: "Deposit", icon: "💰" },
    { id: "exchange", label: "Exchange", icon: "🔄" },
    { id: "pay", label: "Pay", icon: "📱" },
    { id: "request", label: "Request", icon: "📋" },
    { id: "history", label: "History", icon: "📜" },
  ];

  if (!profile || !wallets) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900">
          Welcome back, {profile.name}! 👋
        </h2>
        <p className="text-gray-600 mt-2">Manage your global finances with ease</p>
        <div className="mt-4 inline-flex items-center space-x-2 bg-blue-50 px-4 py-2 rounded-lg">
          <span className="text-blue-600 font-medium">Your GlobeWallet ID:</span>
          <span className="font-mono font-bold text-blue-800">
            {profile.globeWalletId === "Not Set" ? "Not Set - Please recreate profile" : profile.globeWalletId}
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-2">
        <nav className="flex space-x-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-medium transition-all ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              }`}
            >
              <span className="text-lg">{tab.icon}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-[500px]">
        {activeTab === "overview" && <WalletOverview wallets={wallets} />}
        {activeTab === "deposit" && <DepositForm />}
        {activeTab === "exchange" && <ExchangeForm wallets={wallets} />}
        {activeTab === "pay" && <PaymentHub />}
        {activeTab === "request" && <PaymentRequest />}
        {activeTab === "history" && <TransactionHistory />}
      </div>
    </div>
  );
}
