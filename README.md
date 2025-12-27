# 🟣 **Secret Profit Gate — Confidential Pro League Eligibility with Zama FHE**

**Secret Profit Gate** is a privacy-preserving on-chain access control system built on **Zama’s FHEVM**.

Users submit their **profit & loss (PnL)** in encrypted form. The smart contract verifies eligibility for a **Pro
League** without ever seeing or revealing the actual PnL value.

Only the final decision — **eligible / not eligible** — is made publicly readable.

---

## ✨ Overview

This project demonstrates how **Fully Homomorphic Encryption (FHE)** can be used to:

- Verify financial conditions **without revealing private data**
- Enforce access control based on encrypted values
- Keep sensitive user metrics confidential on-chain
- Combine trustless smart contracts with privacy-preserving UX

The blockchain never learns users’ profits — only whether they pass the gate.

---

## 🔒 Core Features

### 1️⃣ Encrypted PnL Submission

Users submit their profit or loss locally in the browser:

- PnL is encrypted **client-side**
- Plaintext never leaves the browser
- Only encrypted ciphertext + proof are sent on-chain

```ts
const input = relayer.createEncryptedInput(contractAddress, account);
input.add64(pnl);

const { handles, inputProof } = await input.encrypt();
await contract.submitPnL(handles[0], inputProof);
```

---

### 2️⃣ Confidential On-Chain Eligibility Check

The smart contract:

- Stores encrypted PnL (`euint64`)
- Compares it against an encrypted threshold
- Computes eligibility **inside FHE**
- Never accesses plaintext values

```solidity
ebool eligible = FHE.ge(eUserPnL, eMinPnL);
```

---

### 3️⃣ Public Eligibility Result (No Data Leak)

Only the final result is made publicly decryptable:

- ✅ `eligible`
- ❌ `not eligible`

```solidity
FHE.makePubliclyDecryptable(A.eEligible);
```

Anyone can verify the decision, but **no one can see the PnL**.

---

### 4️⃣ Owner-Controlled Encrypted Threshold

The Pro League threshold is also encrypted:

- Set by the contract owner
- Never revealed in plaintext
- Can be updated without redeploying

```solidity
function setMinPnL(externalEuint64 _minPnL, bytes calldata proof) external onlyOwner;
```

---

### 5️⃣ Fully Instrumented Frontend

The frontend includes:

- Wallet connection (Ethers v6)
- Client-side encryption via Zama Relayer SDK
- Public decryption of eligibility results
- Owner-only admin panel
- **ZAMA-branded logging system** for debugging and demos

Example console logs:

```
⚡ EVENT Submit encrypted PnL
🔧 STEP Encrypting PnL
📡 TX Calling submitPnL()
✔ SUCCESS submitPnL confirmed
🌐 PUBLIC DECRYPT RESULT { eligible: true }
```

---

## 📦 Project Structure

```
contracts/
 └── SecretProfitGate.sol

frontend/
 └── index.html
     ├── ZAMA Logger
     ├── Wallet connection
     ├── Encrypted PnL submit
     ├── Public decrypt
     ├── Admin threshold control

Project Root
├── hardhat.config.ts
├── package.json
├── scripts/
│   └── deploy.ts
├── server.js
└── README.md
```

---

## 🧠 Smart Contract Summary

### `submitPnL(encPnL, proof)`

- Accepts encrypted PnL
- Stores ciphertext
- Computes encrypted eligibility
- Emits publicly readable decision handle

```solidity
event EligibilityChecked(address indexed user, bytes32 decisionHandle);
```

---

### `getEligibilityHandle(user)`

- Returns eligibility handle
- Publicly decryptable
- Returns `0x0` if no decision yet

---

### `getMyPnLHandle()`

- Returns encrypted PnL handle
- Can be decrypted **only by the user**
- Requires `userDecrypt` on frontend

---

### `setMinPnL(encMinPnL, proof)` — owner only

- Updates encrypted eligibility threshold
- Makes threshold publicly decryptable (optional transparency)

---

## 🔐 Privacy Model

| Data            | Visibility         |
| --------------- | ------------------ |
| User PnL        | ❌ Never revealed  |
| PnL ciphertext  | ✅ Stored on-chain |
| Threshold value | ❌ Encrypted       |
| Eligibility     | ✅ Public          |
| User address    | ✅ Public          |

---

## 🌐 Frontend Data Flow

```
User Browser
   │
   │ enter PnL
   │ encrypt locally
   ▼
Zama Relayer SDK
   │ ciphertext + proof
   ▼
FHEVM Smart Contract
   │ encrypted comparison
   ▼
Eligibility Handle
   │
   ▼
Frontend
   │ publicDecrypt
   ▼
Eligible / Not Eligible
```

---

## 🛡 Security & Design Notes

✔ No plaintext PnL on-chain ✔ No financial data leakage ✔ All encryption client-side ✔ Minimal FHE operations ✔ No
FHE in view functions ✔ Owner-only admin controls ✔ Public verification without privacy loss

---

## 🚀 Deployment

### 1. Deploy smart contract

```bash
npx hardhat run scripts/deploy.ts --network sepolia
```

### 2. Update frontend config

```js
const CONTRACT_ADDRESS = "0xeA5821cBb6A84Cafc4b346a2A65bF12bD4DB3E02";
```

### 3. Serve frontend

```bash
npm run start
```

Open: 👉 **[http://localhost:3001](http://localhost:3001)**

---

## 🧪 Tech Stack

- **Zama FHEVM**
- **Zama Relayer SDK**
- **Solidity 0.8.24**
- **Ethers.js v6**
- **Sepolia Testnet**
- **Vanilla JS + HTML**

---

## 📄 License

MIT

---

## 🤝 Credits

Built with ❤️ using **Zama Fully Homomorphic Encryption**. Privacy-first smart contracts made possible by **Zama
FHEVM**.

---
