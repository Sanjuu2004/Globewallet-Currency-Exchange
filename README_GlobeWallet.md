💱 GlobeWallet – Multi-Currency Digital Wallet
=============================================

### 🌐 Live Prototype

🔗 **Deployed Link:** <https://notable-raccoon-611.convex.app/>

🧭 Overview
----------

**GlobeWallet** is an AI-enhanced **multi-currency digital wallet** that lets
users manage, exchange, and send money globally with ease.  
It integrates **QR payments**, **manual identifiers**, and **real-time Convex
backend logic**, ensuring secure and instant transactions.

Users can: - 💰 Deposit and exchange funds in multiple currencies  
- 📱 Pay using **QR codes** or **manual identifiers (ID / phone / account)**  
- 🧠 Experience **real-time validation**, **instant confirmation**, and **dynamic
fee calculations**

This project is a **fully functional MVP** showcasing advanced fintech logic,
seamless UX, and modern full-stack engineering.

🧱 Project Architecture
----------------------

GlobeWallet follows a **clean separation** between frontend and backend,
ensuring scalability, maintainability, and clarity.

### ⚙️ Backend – Convex Functions

| File                     | Description                                                              |
|--------------------------|--------------------------------------------------------------------------|
| `convex/schema.ts`       | Database schema with GlobeWallet IDs, phone numbers, and account numbers |
| `convex/users.ts`        | User profile management with unique identifiers                          |
| `convex/wallet.ts`       | Wallet operations such as deposit and exchange                           |
| `convex/payments.ts`     | Payment processing via QR and manual identifiers                         |
| `convex/transactions.ts` | Transaction history, tracking, and analytics                             |
| Other Files              | Includes router, authentication, and schema helpers                      |

>   ✅ **Traits:**  
>   - Real-time Convex data sync  
>   - Type-safe backend functions  
>   - Secure schema migration and data validation  
>   - Transactional consistency for payments and exchanges

### 🎨 Frontend – React Components

| Component            | Purpose                                              |
|----------------------|------------------------------------------------------|
| `Dashboard.tsx`      | Main dashboard with navigation and wallet summary    |
| `WalletOverview.tsx` | Displays balances and account details                |
| `PaymentHub.tsx`     | Centralized hub for QR and manual payment options    |
| `PaymentScanner.tsx` | QR code scanning and payment initiation              |
| `ManualPayment.tsx`  | Manual transactions via ID, phone, or account number |
| `ProfileSetup.tsx`   | User onboarding and profile setup with phone input   |
| Other Components     | Deposit, Exchange, Request, Transaction History      |

>   ✅ **Traits:**  
>   - Tailwind CSS responsive UI  
>   - Live recipient lookup & validation  
>   - Copy-to-clipboard for wallet identifiers  
>   - Dynamic fee preview before payment  
>   - Optimized for mobile and desktop

💳 New Payment Features
----------------------

### 1. **Multiple Payment Methods**

Two payment flows in one unified interface: - 📱 **QR Code Scanning:** Quick
transactions using QR  
- 💳 **Manual Payment:** Enter GlobeWallet ID, phone, or account manually

### 2. **GlobeWallet ID System**

Every user receives: - Unique GlobeWallet ID – `GW12345ABC`  
- Account Number – `4123456789012`  
- Optional Phone Number for easy lookup

### 3. **Manual Payment Options**

Supports sending funds using: - GlobeWallet ID  
- Phone Number  
- Account Number

### 4. **Enhanced UX**

-   🧾 Real-time recipient verification before confirmation  
    

-   💬 Fee preview and transaction confirmation  
    

-   🔄 Migration support for existing users  
    

-   📋 One-click copy for IDs and accounts

🔧 Technical Highlights
----------------------

| Feature                     | Description                                          |
|-----------------------------|------------------------------------------------------|
| **Schema Migration**        | Optional fields for backward compatibility           |
| **Type Safety**             | Fully typed backend using TypeScript                 |
| **Real-Time Validation**    | Instant recipient verification before sending money  |
| **Dynamic Fee Calculation** | Automatic computation based on amount and currency   |
| **Transaction Tracking**    | Detailed record with method, timestamp, and currency |

🧩 Tech Stack
------------

| Layer              | Technologies                             |
|--------------------|------------------------------------------|
| **Frontend**       | React, TypeScript, Vite, Tailwind CSS    |
| **Backend**        | Convex Functions (TypeScript), Convex DB |
| **Authentication** | Convex Auth                              |
| **Build Tools**    | ESLint, PostCSS                          |
| **Deployment**     | Convex Cloud                             |

📂 Folder Structure
------------------

~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
globewallet_multi-currency_digital_wallet/
│
├── .env.local                 # Environment variables (never commit)
├── package.json               # Dependencies and scripts
├── vite.config.js             # Vite configuration
├── tailwind.config.js         # Tailwind settings
│
├── 📁 src/                    # Frontend (React Components)
│   ├── components/
│   │   ├── Dashboard.tsx
│   │   ├── WalletOverview.tsx
│   │   ├── PaymentHub.tsx
│   │   ├── PaymentScanner.tsx
│   │   ├── ManualPayment.tsx
│   │   ├── ProfileSetup.tsx
│   │   └── ...
│
├── 📁 convex/                 # Backend (Convex Functions)
│   ├── schema.ts
│   ├── users.ts
│   ├── wallet.ts
│   ├── payments.ts
│   ├── transactions.ts
│   ├── router.ts
│   └── ...
│
├── 📁 dist/                   # Build output
│   ├── assets/
│   │   ├── index.js
│   │   ├── index.css
│   └── index.html
│
└── 📄 README.md               # Documentation
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

🚀 Getting Started
-----------------

### 🧠 Run Locally

~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Build for production
npm run build

# 4. Deploy backend to Convex
npx convex deploy
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

🌐 Deployment
------------

This project is deployed using **Convex Cloud**, ensuring secure and scalable
real-time performance.

🔗 **Live URL:** <https://notable-raccoon-611.convex.app/>

🏁 Conclusion
------------

**GlobeWallet** represents a modern fintech innovation — a **real-time,
multi-currency wallet** that combines convenience, transparency, and trust.  
Built with precision and clarity, this MVP demonstrates the future of digital
payments through automation, clean design, and robust backend logic.

>   *“Empowering Global Payments, One Wallet at a Time.”*

👨‍💻 Author
---------

**Sanju K**  
📧 sanjuu04k\@gmail.com  
🌐 [LinkedIn](https://linkedin.com/in/sanju) • [GitHub](https://github.com/Sanju)
