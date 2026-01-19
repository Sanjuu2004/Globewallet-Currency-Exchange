import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function PaymentScanner() {
  const [qrCode, setQrCode] = useState("");
  const [transactionPassword, setTransactionPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);

  const paymentRequest = useQuery(
    api.payments.getPaymentRequest,
    qrCode ? { qrCode } : "skip"
  );
  const processQRPayment = useMutation(api.payments.processQRPayment);

  const handleQrSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (qrCode.trim()) {
      setShowPaymentDetails(true);
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!transactionPassword) {
      toast.error("Please enter your transaction password");
      return;
    }

    setIsLoading(true);
    try {
      const result = await processQRPayment({
        qrCode,
        transactionPassword,
      });
      
      toast.success(
        `Payment successful! Paid ${result.amount} (Fee: ${result.fee.toFixed(2)})`
      );
      setQrCode("");
      setTransactionPassword("");
      setShowPaymentDetails(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment failed");
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate fee for display
  const calculateFee = (amount: number, currency: string) => {
    let baseFee = 0.5;
    if (amount > 1000) baseFee += 0.5;
    if (amount > 5000) baseFee += 0.5;
    if (amount > 10000) baseFee += 0.5;

    const currencyMultipliers: Record<string, number> = {
      USD: 1.0, EUR: 1.1, GBP: 1.2, JPY: 0.8, CAD: 0.9, AUD: 0.9,
    };
    const multiplier = currencyMultipliers[currency] || 1.0;
    const feePercentage = Math.min(baseFee * multiplier, 2.0);
    return amount * (feePercentage / 100);
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-2xl">📱</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Scan & Pay</h2>
          <p className="text-gray-600 mt-2">Enter QR code to make a payment</p>
        </div>

        {!showPaymentDetails ? (
          <form onSubmit={handleQrSubmit} className="space-y-6">
            <div>
              <label htmlFor="qrCode" className="block text-sm font-medium text-gray-700 mb-2">
                QR Code
              </label>
              <input
                id="qrCode"
                type="text"
                value={qrCode}
                onChange={(e) => setQrCode(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                placeholder="Enter QR code (e.g., QR_ABC123DEF)"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                In a real app, this would be scanned with your camera
              </p>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-purple-600 hover:to-pink-700 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-all"
            >
              Scan QR Code
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            {paymentRequest === undefined ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Loading payment details...</p>
              </div>
            ) : paymentRequest === null ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-red-600 text-xl">❌</span>
                </div>
                <p className="text-red-600 font-medium">Payment request not found</p>
                <button
                  onClick={() => {
                    setShowPaymentDetails(false);
                    setQrCode("");
                  }}
                  className="mt-4 text-purple-600 hover:text-purple-700"
                >
                  Try another QR code
                </button>
              </div>
            ) : paymentRequest.status === "expired" ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-yellow-600 text-xl">⏰</span>
                </div>
                <p className="text-yellow-600 font-medium">Payment request has expired</p>
                <button
                  onClick={() => {
                    setShowPaymentDetails(false);
                    setQrCode("");
                  }}
                  className="mt-4 text-purple-600 hover:text-purple-700"
                >
                  Try another QR code
                </button>
              </div>
            ) : paymentRequest.status === "paid" ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-green-600 text-xl">✅</span>
                </div>
                <p className="text-green-600 font-medium">Payment already completed</p>
                <button
                  onClick={() => {
                    setShowPaymentDetails(false);
                    setQrCode("");
                  }}
                  className="mt-4 text-purple-600 hover:text-purple-700"
                >
                  Try another QR code
                </button>
              </div>
            ) : (
              <>
                {/* Payment Details */}
                <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Pay to:</span>
                    <span className="font-medium">{paymentRequest.requesterName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Amount:</span>
                    <span className="font-bold text-lg">
                      {paymentRequest.amount} {paymentRequest.currency}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Description:</span>
                    <span className="font-medium">{paymentRequest.description}</span>
                  </div>
                  <div className="flex justify-between text-red-600">
                    <span>Transaction fee:</span>
                    <span>
                      {calculateFee(paymentRequest.amount, paymentRequest.currency).toFixed(2)} {paymentRequest.currency}
                    </span>
                  </div>
                  <div className="border-t pt-2 flex justify-between font-bold">
                    <span>Total to pay:</span>
                    <span>
                      {(paymentRequest.amount + calculateFee(paymentRequest.amount, paymentRequest.currency)).toFixed(2)} {paymentRequest.currency}
                    </span>
                  </div>
                </div>

                <form onSubmit={handlePayment} className="space-y-4">
                  <div>
                    <label htmlFor="transactionPassword" className="block text-sm font-medium text-gray-700 mb-2">
                      Transaction Password
                    </label>
                    <input
                      id="transactionPassword"
                      type="password"
                      value={transactionPassword}
                      onChange={(e) => setTransactionPassword(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="Enter your transaction password"
                      required
                    />
                  </div>

                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPaymentDetails(false);
                        setQrCode("");
                        setTransactionPassword("");
                      }}
                      className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg font-semibold hover:bg-gray-300 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex-1 bg-gradient-to-r from-purple-500 to-pink-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-purple-600 hover:to-pink-700 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                          Processing...
                        </div>
                      ) : (
                        "Confirm Payment"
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
