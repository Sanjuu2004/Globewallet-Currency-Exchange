import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function TransactionHistory() {
  const [filter, setFilter] = useState<"all" | "deposit" | "exchange" | "payment">("all");
  
  const transactions = useQuery(api.transactions.getTransactionHistory, {
    paginationOpts: { numItems: 20, cursor: null },
    type: filter === "all" ? undefined : filter,
  });

  const getTransactionIcon = (type: string, paymentMethod?: string) => {
    if (type === "deposit") return "💰";
    if (type === "exchange") return "🔄";
    if (type === "payment") {
      return paymentMethod === "qr" ? "📱" : "💳";
    }
    return "📄";
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case "deposit": return "bg-green-100 text-green-800";
      case "exchange": return "bg-blue-100 text-blue-800";
      case "payment": return "bg-purple-100 text-purple-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Transaction History</h2>
            <p className="text-gray-600 mt-2">View all your transactions and payments</p>
          </div>
          
          <div className="mt-4 sm:mt-0">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Transactions</option>
              <option value="deposit">Deposits</option>
              <option value="exchange">Exchanges</option>
              <option value="payment">Payments</option>
            </select>
          </div>
        </div>

        {transactions === undefined ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : transactions.page.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-gray-400 text-2xl">📄</span>
            </div>
            <p className="text-gray-500 font-medium">No transactions found</p>
            <p className="text-gray-400 text-sm mt-1">Your transaction history will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {transactions.page.map((transaction) => (
              <div
                key={transaction._id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${getTransactionColor(transaction.type)}`}>
                    <span className="text-lg">
                      {getTransactionIcon(transaction.type, transaction.paymentMethod)}
                    </span>
                  </div>
                  
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="font-medium text-gray-900 capitalize">
                        {transaction.type}
                        {transaction.paymentMethod && (
                          <span className="text-sm text-gray-500 ml-1">
                            ({transaction.paymentMethod === "qr" ? "QR Code" : "Manual"})
                          </span>
                        )}
                      </p>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        transaction.status === "completed" ? "bg-green-100 text-green-800" :
                        transaction.status === "pending" ? "bg-yellow-100 text-yellow-800" :
                        "bg-red-100 text-red-800"
                      }`}>
                        {transaction.status}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-600 mt-1">{transaction.description}</p>
                    
                    {transaction.recipientName && (
                      <p className="text-xs text-gray-500 mt-1">
                        To: {transaction.recipientName}
                        {transaction.recipientIdentifier && (
                          <span className="ml-1">({transaction.recipientIdentifier})</span>
                        )}
                      </p>
                    )}
                    
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(transaction.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <p className="font-semibold text-gray-900">
                    {transaction.toAmount.toFixed(2)} {transaction.toCurrency}
                  </p>
                  
                  {transaction.fee > 0 && (
                    <p className="text-xs text-red-600 mt-1">
                      Fee: {transaction.fee.toFixed(2)} {transaction.toCurrency}
                    </p>
                  )}
                  
                  {transaction.fromAmount && transaction.fromCurrency && (
                    <p className="text-xs text-gray-500 mt-1">
                      From: {transaction.fromAmount.toFixed(2)} {transaction.fromCurrency}
                    </p>
                  )}
                </div>
              </div>
            ))}
            
            {!transactions.isDone && (
              <div className="text-center py-4">
                <button className="text-blue-600 hover:text-blue-700 font-medium">
                  Load More
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
