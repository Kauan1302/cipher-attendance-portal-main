/**
 * Contract interaction helpers.
 *
 * Responsibilities:
 * - Connect to the SecretAttendance contract
 * - Provide type-safe wrappers for frequently used calls
 */

import { ethers, type BrowserProvider, type JsonRpcProvider, type Signer } from 'ethers';

// Contract ABI generated from contracts/index.sol
const CONTRACT_ABI = [
  // version query
  'function version() external pure returns (string)',

  // encrypted attendance submission
  'function addAttendance(bytes32 deltaExt, bytes calldata proof) external returns (bytes32)',

  // returns the encrypted total handle for the caller
  'function getMyTotalHandle() external view returns (bytes32)',

  // emitted whenever the total changes
  'event TotalUpdated(address indexed user, bytes32 totalHandle)',
] as const;

// Contract address - must be updated after deploying
// Uses the environment variable or falls back to zero address for safety
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || ZERO_ADDRESS;
const FALLBACK_RPC_URL = import.meta.env.VITE_SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';
let cachedRpcProvider: JsonRpcProvider | null = null;

/** Returns the injected browser provider (MetaMask). */
export async function getProvider(): Promise<BrowserProvider> {
  if (typeof window.ethereum === 'undefined') {
    throw new Error('MetaMask not installed');
  }

  return new ethers.BrowserProvider(window.ethereum);
}

/** Returns a static RPC provider that does not depend on MetaMask. */
export function getRpcProvider(): JsonRpcProvider {
  if (!cachedRpcProvider) {
    cachedRpcProvider = new ethers.JsonRpcProvider(FALLBACK_RPC_URL, {
      name: 'sepolia',
      chainId: 11155111,
    });
  }
  return cachedRpcProvider;
}

/** Returns the signer for the connected account. */
export async function getSigner(): Promise<Signer> {
  const provider = await getProvider();
  return provider.getSigner();
}

/** Returns a signer-connected contract instance. */
export async function getContract() {
  const signer = await getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
}

/** Returns a read-only contract instance (provider only). */
export async function getReadOnlyContract() {
  let provider: BrowserProvider | JsonRpcProvider;
  try {
    provider = await getProvider();
  } catch {
    provider = getRpcProvider();
  }
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
}

/** Checks whether the contract bytecode exists at the configured address. */
export async function isContractDeployed(): Promise<boolean> {
  try {
    if (CONTRACT_ADDRESS === ZERO_ADDRESS) {
      return false;
    }

    const providers: Array<BrowserProvider | JsonRpcProvider> = [];
    try {
      providers.push(await getProvider());
    } catch {
      // ignore - fall back to the static RPC provider when MetaMask is unavailable
    }
    providers.push(getRpcProvider());

    for (const provider of providers) {
      try {
        const code = await provider.getCode(CONTRACT_ADDRESS);
        if (code && code !== '0x') {
          return true;
        }
      } catch (error) {
        console.warn('[Contract] Failed to fetch code from provider:', error);
      }
    }

    return false;
  } catch (error) {
    console.error('Error checking contract deployment:', error);
    return false;
  }
}

/** Convenience helper for verifying basic connectivity. */
export async function getContractVersion(): Promise<string> {
  const contract = await getReadOnlyContract();
  return contract.version();
}

// Export contract address for other modules
export { CONTRACT_ADDRESS };
