/**
 * FHE SDK bootstrap utilities based on the Zama FHE developer guide v9.0 (2025-11-19).
 *
 * ⭐ FHEVM 0.9.1 + Relayer SDK 0.3.0-5
 *
 * Highlights:
 * 1. Import the `/web` bundle (Vite projects must not use `/bundle`).
 * 2. Lazy initialization prevents white screens while WASM loads.
 * 3. Singleton instance guarantees initialization happens only once.
 * 4. Concurrent calls wait for the same initialization promise.
 *
 * FHEVM 0.9 changes:
 * - Frontend SDK: @zama-fhe/relayer-sdk@0.3.0-5
 * - Contract lib: @fhevm/solidity@0.9.1
 * - Architecture: event-driven (contract → event → frontend decrypts → callback)
 *
 * Reference docs:
 * - Error #9: wrong import path inside Vite projects
 * - Error #4: initializing immediately on page load causes blank screens
 * - Error #2: forgetting to call initSDK()
 */

import { createInstance, initSDK, type FheInstance, SepoliaConfig } from '@zama-fhe/relayer-sdk/web';

// Predefined Sepolia configuration shipped with the SDK (FHEVM 0.9).
// Includes every mandatory contract address:
// - verifyingContractAddressDecryption
// - verifyingContractAddressInputVerification
// - kmsContractAddress
// - inputVerifierContractAddress
// - aclContractAddress
// - gatewayChainId

// Singleton FHE instance
let fheInstance: FheInstance | null = null;

// Initialization state flags
let isInitialized = false;
let isInitializing = false;
let initializationPromise: Promise<FheInstance> | null = null;

/**
 * Initializes the FHE SDK.
 *
 * @returns The initialized FHE instance.
 * @throws When initialization fails.
 *
 * Notes:
 * - Singleton pattern ensures repeated calls reuse the same instance.
 * - Concurrent invocations wait on the same initialization promise.
 * - Lazy loading keeps the first render snappy.
 */
export async function initializeFHE(): Promise<FheInstance> {
  // Return immediately if initialization already happened
  if (fheInstance && isInitialized) {
    return fheInstance;
  }

  // Reuse the ongoing initialization promise
  if (isInitializing && initializationPromise) {
    return initializationPromise;
  }

  // Kick off initialization
  isInitializing = true;

  initializationPromise = (async () => {
    try {
      console.log('[FHE] Initializing SDK...');

      // Step 1: prepare the WASM runtime
      await initSDK();
      console.log('[FHE] WASM initialized');

      // Step 2: create the FHE instance
      const instance = await createInstance(SepoliaConfig);
      console.log('[FHE] Instance created successfully');

      fheInstance = instance;
      isInitialized = true;

      return instance;
    } catch (error) {
      console.error('[FHE] Initialization failed:', error);
      isInitializing = false;
      initializationPromise = null;
      throw new Error(`FHE initialization failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      isInitializing = false;
    }
  })();

  return initializationPromise;
}

/**
 * @returns The initialized FHE instance or null when not ready yet.
 */
export function getFHEInstance(): FheInstance | null {
  return fheInstance;
}

/** Indicates whether initialization finished successfully. */
export function isFHEInitialized(): boolean {
  return isInitialized && fheInstance !== null;
}

/** Resets the singleton (mainly for testing). */
export function resetFHE(): void {
  fheInstance = null;
  isInitialized = false;
  isInitializing = false;
  initializationPromise = null;
}

// Export configuration for other modules
export { SepoliaConfig };
export type { FheInstance };
