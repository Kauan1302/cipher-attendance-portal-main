# SecretAttendance

SecretAttendance is a privacy-preserving attendance tracker that keeps every data point encrypted end-to-end. Users submit encrypted day counts through the Relayer SDK, the Solidity contract aggregates the ciphertexts on Ethereum Sepolia, and only the original sender can decrypt the running total locally.

## Features
- End-to-end encrypted attendance submission using Zama FHEVM 0.9.1
- Relayer SDK powered proof generation and handle management
- Frontend written in React + TypeScript + Vite with shadcn/ui components
- Hardhat based Solidity project targeting the Cancun EVM upgrade
- Opinionated helper libraries for FHE initialization, error handling, and contract calls

## Tech Stack
- Frontend: React 18, TypeScript, Vite 5, Tailwind CSS, shadcn/ui
- Encryption: `@zama-fhe/relayer-sdk@0.3.0-5`
- Smart contract: Solidity 0.8.24, `@fhevm/solidity@0.9.1`, Hardhat
- Tooling: ESLint, Bun lockfile, Vite config with polyfills for crypto APIs

## Getting Started
```bash
npm install
cp .env.example .env
# set PRIVATE_KEY and VITE_CONTRACT_ADDRESS
npm run dev
```

## Deployment Workflow
1. Configure `.env` with a Sepolia wallet private key.
2. Compile and deploy using Hardhat (`npx hardhat run scripts/deploy.cjs --network sepolia`).
3. Copy the printed address into `VITE_CONTRACT_ADDRESS`.
4. Optional: verify the contract with `npx hardhat verify` once `ETHERSCAN_API_KEY` is set.
5. Launch the frontend and connect MetaMask on Sepolia to add encrypted attendance days.

## Key Files
- `contracts/index.sol` – SecretAttendance smart contract with encrypted storage per user.
- `src/lib/fhe.ts` – lazy-initialized FHE helper built on Relayer SDK `/web` bundle.
- `src/lib/fhe-errors.ts` – central error parser and human readable messaging.
- `src/components/AttendanceManager.tsx` – UI for submitting days and decrypting totals.
- `scripts/quick-deploy.sh` – shell helper that orchestrates clean/build/deploy/verify steps.

## Testing
- `npm run test` – runs Hardhat unit tests.
- `scripts/test-contract.ts` – sanity-check script for already deployed contracts.

## License
MIT
