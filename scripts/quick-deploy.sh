#!/bin/bash

# Quick deployment script for SecretAttendance
# Usage: ./scripts/quick-deploy.sh

set -e  # stop immediately on error

echo "🚀 SecretAttendance quick deployment"
echo "================================"
echo ""

# Verify the .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found"
    echo "   Copy .env.example to .env and set PRIVATE_KEY"
    exit 1
fi

# Ensure PRIVATE_KEY is present
if ! grep -q "^PRIVATE_KEY=" .env || grep -q "^PRIVATE_KEY=$" .env; then
    echo "❌ Error: PRIVATE_KEY is missing"
    echo "   Add PRIVATE_KEY to the .env file"
    exit 1
fi

echo "✅ Environment variables look good"
echo ""

# Step 1: clean artifacts
echo "🧹 Step 1/4: cleaning previous builds..."
npm run clean > /dev/null 2>&1 || true
echo "   ✅ Done"
echo ""

# Step 2: compile contracts
echo "🔨 Step 2/4: compiling contracts..."
npm run compile
echo "   ✅ Done"
echo ""

# Step 3: deploy the contract
echo "🚀 Step 3/4: deploying to Sepolia..."
npm run deploy

# Remind the user to update .env
echo ""
echo "📝 Step 4/4: update the .env file"
echo "   Copy the printed contract address into:"
echo "   VITE_CONTRACT_ADDRESS=<deployed address>"
echo ""

# Ask whether to verify the contract now
read -p "❓ Verify the contract now? (requires ETHERSCAN_API_KEY) [y/N]: " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if ! grep -q "^ETHERSCAN_API_KEY=" .env || grep -q "^ETHERSCAN_API_KEY=$" .env; then
        echo "⚠️  ETHERSCAN_API_KEY is missing, skipping verification"
    else
        read -p "Enter the deployed contract address: " CONTRACT_ADDRESS
        echo "🔍 Verifying contract..."
        npx hardhat verify --network sepolia "$CONTRACT_ADDRESS"
    fi
fi

echo ""
echo "🎉 Deployment pipeline finished!"
echo ""
echo "📋 Next steps:"
echo "1. ✅ Confirm .env contains the latest VITE_CONTRACT_ADDRESS"
echo "2. ✅ Start the frontend: npm run dev"
echo "3. ✅ Exercise the full encrypted flow"
echo ""
