import { useState } from "react";
import { useMutation } from "convex/react";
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

export function PaymentRequest() {
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [generatedQR, setGeneratedQR] = useState<string | null>(null);

  const createPaymentRequest = useMutation(api.payments.createPaymentRequest);

  const handleSubmit = async (e: React.FormEvent) => {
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

    setIsLoading(true);
    try {
      const result = await createPaymentRequest({
        amount: amountNum,
        currency,
        description: description.trim(),
      });
      
      setGeneratedQR(result.qrCode);
      toast.success("Payment request created successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create payment request");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewRequest = () => {
    setGeneratedQR(null);
    setAmount("");
    setDescription("");
  };

  const copyQRCode = () => {
    if (generatedQR) {
      navigator.clipboard.writeText(generatedQR);
      toast.success("QR code copied to clipboard!");
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-orange-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-2xl">📋</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Request Payment</h2>
          <p className="text-gray-600 mt-2">Create a QR code for others to pay you</p>
        </div>

        {!generatedQR ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="currency" className="block text-sm font-medium text-gray-700 mb-2">
                Currency
              </label>
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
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
                Amount to Request
              </label>
              <input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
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
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                placeholder="What is this payment for?"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-orange-600 hover:to-red-700 focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Creating...
                </div>
              ) : (
                "Create Payment Request"
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-green-600 text-3xl">✅</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Payment Request Created!</h3>
              <p className="text-gray-600">Share this QR code with the payer</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-6 text-center">
              <div className="bg-white rounded-lg p-4 mb-4 border-2 border-dashed border-gray-300">
                <div className="text-6xl mb-2">📱</div>
                <p className="text-sm text-gray-600 mb-2">QR Code</p>
                <p className="font-mono text-lg font-bold text-gray-900 break-all">
                  {generatedQR}
                </p>
              </div>
              
              <div className="space-y-2 text-sm text-gray-600">
                <p><strong>Amount:</strong> {amount} {currency}</p>
                <p><strong>Description:</strong> {description}</p>
                <p><strong>Expires:</strong> 15 minutes from now</p>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={copyQRCode}
                className="flex-1 bg-blue-100 text-blue-700 py-3 px-4 rounded-lg font-semibold hover:bg-blue-200 transition-all"
              >
                Copy QR Code
              </button>
              <button
                onClick={handleNewRequest}
                className="flex-1 bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-orange-600 hover:to-red-700 transition-all"
              >
                New Request
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
