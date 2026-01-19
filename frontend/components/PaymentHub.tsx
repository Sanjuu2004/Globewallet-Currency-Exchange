import { useState } from "react";
import { PaymentScanner } from "./PaymentScanner";
import { ManualPayment } from "./ManualPayment";

export function PaymentHub() {
  const [activeMethod, setActiveMethod] = useState<"qr" | "manual">("qr");

  return (
    <div className="space-y-6">
      {/* Payment Method Selection */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-2">
        <div className="flex space-x-1">
          <button
            onClick={() => setActiveMethod("qr")}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-medium transition-all ${
              activeMethod === "qr"
                ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <span className="text-lg">📱</span>
            <span>QR Code</span>
          </button>
          <button
            onClick={() => setActiveMethod("manual")}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-medium transition-all ${
              activeMethod === "manual"
                ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <span className="text-lg">💳</span>
            <span>Manual</span>
          </button>
        </div>
      </div>

      {/* Payment Method Content */}
      <div>
        {activeMethod === "qr" && <PaymentScanner />}
        {activeMethod === "manual" && <ManualPayment />}
      </div>
    </div>
  );
}
