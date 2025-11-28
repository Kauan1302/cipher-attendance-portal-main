const hre = require("hardhat");

/**
 * Deploys the SecretAttendance contract.
 *
 * Usage:
 * npx hardhat run scripts/deploy.cjs --network sepolia
 */
async function main() {
  console.log("🚀 Deploying SecretAttendance contract...\n");

  // Select the first signer that will deploy the contract
  const [deployer] = await hre.ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);

  // Show the account balance for visibility
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(balance), "ETH\n");

  // Deploy the contract
  console.log("⏳ Deploying contract...");
  const SecretAttendance = await hre.ethers.getContractFactory("SecretAttendance");
  const contract = await SecretAttendance.deploy();

  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log("✅ SecretAttendance deployed to:", contractAddress);

  // Confirm the contract version
  const version = await contract.version();
  console.log("📦 Contract version:", version);

  console.log("\n🎉 Deployment complete!");
  console.log("\n📋 Next steps:");
  console.log("1. Update .env file:");
  console.log(`   VITE_CONTRACT_ADDRESS=${contractAddress}`);
  console.log("\n2. Verify contract on Etherscan (optional):");
  console.log(`   npx hardhat verify --network sepolia ${contractAddress}`);
  console.log("\n3. View on Etherscan:");
  console.log(`   https://sepolia.etherscan.io/address/${contractAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
