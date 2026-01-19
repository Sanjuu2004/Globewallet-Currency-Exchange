import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface Wallet {
  currency: string;
  balance: number;
  lastUpdated: number;
}

interface ExchangeFormProps {
  wallets: Wallet[];
}

const currencies = [
  { code: "USD", name: "US Dollar", flag: "🇺🇸" },
  { code: "EUR", name: "Euro", flag: "🇪🇺" },
  { code: "GBP", name: "British Pound", flag: "🇬🇧" },
  { code: "JPY", name: "Japanese Yen", flag: "🇯🇵" },
  { code: "CAD", name: "Canadian Dollar", flag: "🇨🇦" },
  { code: "AUD", name: "Australian Dollar", flag: "🇦🇺" },
];

export function ExchangeForm({ wallets }: ExchangeFormProps) {
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EUR");
  const [amount, setAmount] = useState("");
  const [transactionPassword, setTransactionPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const exchange = useMutation(api.wallet.exchange);

  // Simulated exchange rates
  const exchangeRates: Record<string, Record<string, number>> = {
    USD: { EUR: 0.85, GBP: 0.73, JPY: 110, CAD: 1.25, AUD: 1.35 },
    EUR: { USD: 1.18, GBP: 0.86, JPY: 129, CAD: 1.47, AUD: 1.59 },
    GBP: { USD: 1.37, EUR: 1.16, JPY: 150, CAD: 1.71, AUD: 1.85 },
    JPY: { USD: 0.009, EUR: 0.0078, GBP: 0.0067, CAD: 0.011, AUD: 0.012 },
    CAD: { USD: 0.80, EUR: 0.68, GBP: 0.58, JPY: 88, AUD: 1.08 },
    AUD: { USD: 0.74, EUR: 0.63, GBP: 0.54, JPY: 81, CAD: 0.93 },
  };

  const getExchangeRate = () => {
    if (fromCurrency === toCurrency) return 1;
    return exchangeRates[fromCurrency]?.[toCurrency] || 1;
  };

  const calculateConversion = () => {
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum)) return 0;
    
    const rate = getExchangeRate();
    const converted = amountNum * rate;
    const fee = converted * 0.01; // 1% fee
    return converted - fee;
  };

  const calculateFee = () => {
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum)) return 0;
    
    const rate = getExchangeRate();
    const converted = amountNum * rate;
    return converted * 0.01; // 1% fee
  };

  const getWalletBalance = (currency: string) => {
    const wallet = wallets.find(w => w.currency === currency);
    return wallet?.balance || 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    if (fromCurrency === toCurrency) {
      toast.error("Please select different currencies");
      return;
    }

    const walletBalance = getWalletBalance(fromCurrency);
    if (amountNum > walletBalance) {
      toast.error("Insufficient funds");
      return;
    }

    if (!transactionPassword) {
      toast.error("Please enter your transaction password");
      return;
    }

    setIsLoading(true);
    try {
      const result = await exchange({
        fromCurrency,
        toCurrency,
        amount: amountNum,
        transactionPassword,
      });
      
      toast.success(
        `Successfully exchanged ${amountNum} ${fromCurrency} to ${result.convertedAmount.toFixed(2)} ${toCurrency}`
      );
      setAmount("");
      setTransactionPassword("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Exchange failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-2xl">🔄</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Currency Exchange</h2>
          <p className="text-gray-600 mt-2">Convert between currencies</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="fromCurrency" className="block text-sm font-medium text-gray-700 mb-2">
              From Currency
            </label>
            <select
              id="fromCurrency"
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            >
              {currencies.map((curr) => (
                <option key={curr.code} value={curr.code}>
                  {curr.flag} {curr.code} - Balance: {getWalletBalance(curr.code).toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
              Amount to Exchange
            </label>
            <input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              max={getWalletBalance(fromCurrency)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder="0.00"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Available: {getWalletBalance(fromCurrency).toFixed(2)} {fromCurrency}
            </p>
          </div>

          <div>
            <label htmlFor="toCurrency" className="block text-sm font-medium text-gray-700 mb-2">
              To Currency
            </label>
            <select
              id="toCurrency"
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            >
              {currencies.map((curr) => (
                <option key={curr.code} value={curr.code}>
                  {curr.flag} {curr.code} - {curr.name}
                </option>
              ))}
            </select>
          </div>

          {amount && fromCurrency !== toCurrency && (
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Exchange Rate:</span>
                <span>1 {fromCurrency} = {getExchangeRate().toFixed(4)} {toCurrency}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>You'll receive:</span>
                <span className="font-semibold">{calculateConversion().toFixed(2)} {toCurrency}</span>
              </div>
              <div className="flex justify-between text-sm text-red-600">
                <span>Exchange fee (1%):</span>
                <span>{calculateFee().toFixed(2)} {toCurrency}</span>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="transactionPassword" className="block text-sm font-medium text-gray-700 mb-2">
              Transaction Password
            </label>
            <input
              id="transactionPassword"
              type="password"
              value={transactionPassword}
              onChange={(e) => setTransactionPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder="Enter your transaction password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || fromCurrency === toCurrency}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Processing...
              </div>
            ) : (
              "Exchange Currency"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
