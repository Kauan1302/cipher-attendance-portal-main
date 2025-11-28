import hardhat from "hardhat";

const { ethers } = hardhat;

/**
 * Smoke test for an already deployed SecretAttendance contract.
 *
 * Usage:
 * npx hardhat run scripts/test-contract.ts --network sepolia
 */
async function main() {
  console.log("🧪 Testing SecretAttendance contract...\n");

  // Read the deployed address from the environment
  const contractAddress = process.env.VITE_CONTRACT_ADDRESS;
  if (!contractAddress || contractAddress === "0x0000000000000000000000000000000000000000") {
    console.error("❌ Error: Contract address not set in .env file");
    console.log("Please deploy the contract first and update VITE_CONTRACT_ADDRESS");
    process.exit(1);
  }

  console.log("📍 Contract address:", contractAddress);

  // Use the first signer to run read operations
  const [tester] = await ethers.getSigners();
  console.log("👤 Testing with account:", tester.address);

  // Attach to the deployed contract
  const SecretAttendance = await ethers.getContractFactory("SecretAttendance");
  const contract = SecretAttendance.attach(contractAddress);

  // Test 1: read the contract version
  console.log("\n📋 Test 1: Get contract version");
  try {
    const version = await contract.version();
    console.log("✅ Version:", version);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("❌ Failed:", message);
  }

  // Test 2: query the default total handle
  console.log("\n📋 Test 2: Query initial total (should be 0x0)");
  try {
    const handle = await contract.getMyTotalHandle();
    console.log("✅ Handle:", handle);
    if (handle === "0x0000000000000000000000000000000000000000000000000000000000000000") {
      console.log("   (No records yet - expected)");
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("❌ Failed:", message);
  }

  console.log("\n✨ Basic tests complete!");
  console.log("\n📝 Note: To test addAttendance, you need to use the frontend");
  console.log("   because it requires FHE encryption and ZK proof generation.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
