import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

const currencies = [
  { code: "USD", name: "US Dollar", flag: "🇺🇸" },
  { code: "EUR", name: "Euro", flag: "🇪🇺" },
  { code: "GBP", name: "British Pound", flag: "🇬🇧" },
  { code: "JPY", name: "Japanese Yen", flag: "🇯🇵" },
  { code: "CAD", name: "Canadian Dollar", flag: "🇨🇦" },
  { code: "AUD", name: "Australian Dollar", flag: "🇦🇺" },
];

export function ManualPayment() {
  const [recipientIdentifier, setRecipientIdentifier] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [description, setDescription] = useState("");
  const [transactionPassword, setTransactionPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const recipient = useQuery(
    api.users.findUserByIdentifier,
    recipientIdentifier.trim() ? { identifier: recipientIdentifier.trim() } : "skip"
  );
  const processManualPayment = useMutation(api.payments.processManualPayment);

  const handleRecipientCheck = () => {
    if (recipientIdentifier.trim()) {
      setShowConfirmation(true);
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    if (!description.trim()) {
      toast.error("Please enter a description");
      return;
    }

    if (!transactionPassword) {
      toast.error("Please enter your transaction password");
      return;
    }

    if (!recipient) {
      toast.error("Recipient not found");
      return;
    }

    setIsLoading(true);
    try {
      const result = await processManualPayment({
        recipientIdentifier: recipientIdentifier.trim(),
        amount: amountNum,
        currency,
        description: description.trim(),
        transactionPassword,
      });
      
      toast.success(
        `Payment successful! Sent ${result.amount} ${currency} to ${result.recipientName}`
      );
      
      // Reset form
      setRecipientIdentifier("");
      setAmount("");
      setDescription("");
      setTransactionPassword("");
      setShowConfirmation(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment failed");
    } finally {
      setIsLoading(false);
    }
  };

  const calculateFee = () => {
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum)) return 0;
    
    let baseFee = 0.5;
    if (amountNum > 1000) baseFee += 0.5;
    if (amountNum > 5000) baseFee += 0.5;
    if (amountNum > 10000) baseFee += 0.5;

    const currencyMultipliers: Record<string, number> = {
      USD: 1.0, EUR: 1.1, GBP: 1.2, JPY: 0.8, CAD: 0.9, AUD: 0.9,
    };
    const multiplier = currencyMultipliers[currency] || 1.0;
    const feePercentage = Math.min(baseFee * multiplier, 2.0);
    return amountNum * (feePercentage / 100);
  };

  const resetForm = () => {
    setShowConfirmation(false);
    setRecipientIdentifier("");
    setAmount("");
    setDescription("");
    setTransactionPassword("");
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-2xl">💳</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Send Money</h2>
          <p className="text-gray-600 mt-2">Send money using GlobeWallet ID, phone number, or account number</p>
        </div>

        {!showConfirmation ? (
          <div className="space-y-6">
            <div>
              <label htmlFor="recipientIdentifier" className="block text-sm font-medium text-gray-700 mb-2">
                Recipient
              </label>
              <input
                id="recipientIdentifier"
                type="text"
                value={recipientIdentifier}
                onChange={(e) => setRecipientIdentifier(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="GlobeWallet ID, phone number, or account number"
                required
              />
              <div className="mt-2 text-xs text-gray-500 space-y-1">
                <p>• GlobeWallet ID: GW12345ABC</p>
                <p>• Phone: +1234567890</p>
                <p>• Account: 4123456789012</p>
              </div>
            </div>

            <button
              onClick={handleRecipientCheck}
              disabled={!recipientIdentifier.trim()}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-indigo-600 hover:to-purple-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Find Recipient
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {recipient === undefined ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Looking up recipient...</p>
              </div>
            ) : recipient === null ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-red-600 text-xl">❌</span>
                </div>
                <p className="text-red-600 font-medium">Recipient not found</p>
                <p className="text-gray-600 text-sm mt-2">Please check the identifier and try again</p>
                <button
                  onClick={resetForm}
                  className="mt-4 text-indigo-600 hover:text-indigo-700"
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                {/* Recipient Found */}
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="text-green-600 text-lg">✅</span>
                    </div>
                    <div>
                      <p className="font-medium text-green-800">Recipient Found</p>
                      <p className="text-green-700">{recipient.name}</p>
                      <p className="text-green-600 text-sm">ID: {recipient.globeWalletId}</p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handlePayment} className="space-y-6">
                  <div>
                    <label htmlFor="currency" className="block text-sm font-medium text-gray-700 mb-2">
                      Currency
                    </label>
                    <select
                      id="currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    >
                      {currencies.map((curr) => (
                        <option key={curr.code} value={curr.code}>
                          {curr.flag} {curr.code} - {curr.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
                      Amount
                    </label>
                    <input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <input
                      id="description"
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                      placeholder="What is this payment for?"
                      required
                    />
                  </div>

                  {amount && (
                    <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Amount:</span>
                        <span>{parseFloat(amount).toFixed(2)} {currency}</span>
                      </div>
                      <div className="flex justify-between text-sm text-red-600">
                        <span>Transaction fee:</span>
                        <span>{calculateFee().toFixed(2)} {currency}</span>
                      </div>
                      <div className="border-t pt-2 flex justify-between font-bold">
                        <span>Total to pay:</span>
                        <span>{(parseFloat(amount) + calculateFee()).toFixed(2)} {currency}</span>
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
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                      placeholder="Enter your transaction password"
                      required
                    />
                  </div>

                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg font-semibold hover:bg-gray-300 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-indigo-600 hover:to-purple-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                          Sending...
                        </div>
                      ) : (
                        "Send Money"
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
