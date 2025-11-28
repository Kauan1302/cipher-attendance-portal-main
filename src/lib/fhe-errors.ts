/**
 * FHE error helpers inspired by the FHE developer guide v9.0 (chapter 17).
 *
 * Produces human friendly error messages and debugging hints.
 */

export enum FHEErrorCode {
  SDK_NOT_INITIALIZED = 'SDK_NOT_INITIALIZED',
  INVALID_PROOF = 'INVALID_PROOF',
  CONTRACT_MISMATCH = 'CONTRACT_MISMATCH',
  ACL_NOT_AUTHORIZED = 'ACL_NOT_AUTHORIZED',
  NETWORK_MISMATCH = 'NETWORK_MISMATCH',
  INVALID_ADDRESS = 'INVALID_ADDRESS',
  TYPE_MISMATCH = 'TYPE_MISMATCH',
  USER_REJECTED = 'USER_REJECTED',
  INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
  CONTRACT_NOT_DEPLOYED = 'CONTRACT_NOT_DEPLOYED',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface FHEError {
  code: FHEErrorCode;
  title: string;
  description: string;
  technicalDetails?: string;
  solution?: string;
}

type ErrorLike = {
  message?: unknown;
  code?: unknown;
};

function isErrorLike(value: unknown): value is ErrorLike {
  return typeof value === 'object' && value !== null;
}

export function getErrorMessage(error: unknown): string {
  if (typeof error === 'string') {
    return error;
  }

  if (error instanceof Error && typeof error.message === 'string') {
    return error.message;
  }

  if (isErrorLike(error) && typeof error.message === 'string') {
    return error.message;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

export function getErrorCode(error: unknown): string | number | undefined {
  if (!isErrorLike(error)) {
    return undefined;
  }

  const { code } = error as { code?: unknown };
  if (typeof code === 'string' || typeof code === 'number') {
    return code;
  }

  return undefined;
}

/** Parses thrown errors and returns a friendly descriptor. */
export function parseFHEError(error: unknown): FHEError {
  const errorMessage = getErrorMessage(error);
  const errorCode = getErrorCode(error);

  // Guide error 17.1: SDK initialization error
  if (errorMessage.includes('instance created without public blockchain key') ||
      errorMessage.includes('WASM not initialized') ||
      errorMessage.includes('initSDK')) {
    return {
      code: FHEErrorCode.SDK_NOT_INITIALIZED,
      title: 'FHE SDK not initialized',
      description: 'The encryption system needs to be initialized first',
      technicalDetails: errorMessage,
      solution: 'Please wait a moment and try again. If the issue persists, refresh the page.',
    };
  }

  // Guide error 17.2: proof verification failure
  if (errorMessage.includes('Invalid proof') ||
      errorMessage.includes('proof verification failed')) {
    return {
      code: FHEErrorCode.INVALID_PROOF,
      title: 'Encryption proof verification failed',
      description: 'The cryptographic proof could not be validated',
      technicalDetails: errorMessage,
      solution: 'Please try the operation again. Make sure all encrypted parameters are from the same encryption call.',
    };
  }

  // Guide error 17.3: contract mismatch
  if (errorMessage.includes('Contract mismatch') ||
      errorMessage.includes('contract address')) {
    return {
      code: FHEErrorCode.CONTRACT_MISMATCH,
      title: 'Contract address mismatch',
      description: 'The encrypted data was created for a different contract',
      technicalDetails: errorMessage,
      solution: 'Please refresh the page and try again.',
    };
  }

  // Guide error 17.5: ACL authorization failure
  if (errorMessage.includes('ACL: not authorized') ||
      errorMessage.includes('not authorized') ||
      errorMessage.includes('permission denied')) {
    return {
      code: FHEErrorCode.ACL_NOT_AUTHORIZED,
      title: 'Access denied',
      description: 'You do not have permission to decrypt this data',
      technicalDetails: errorMessage,
      solution: 'You can only decrypt data that belongs to you or has been explicitly shared with you.',
    };
  }

  // Guide error 17.9: wrong network
  if (errorMessage.includes('Network mismatch') ||
      errorMessage.includes('wrong network') ||
      errorMessage.includes('chainId')) {
    return {
      code: FHEErrorCode.NETWORK_MISMATCH,
      title: 'Wrong network',
      description: 'Your wallet is connected to the wrong network',
      technicalDetails: errorMessage,
      solution: 'Please switch your wallet to Sepolia testnet (Chain ID: 11155111).',
    };
  }

  // Guide error 17.10: invalid address
  if (errorMessage.includes('Invalid address') ||
      errorMessage.includes('invalid address')) {
    return {
      code: FHEErrorCode.INVALID_ADDRESS,
      title: 'Invalid address format',
      description: 'The Ethereum address format is incorrect',
      technicalDetails: errorMessage,
      solution: 'Please make sure you are using a valid Ethereum address.',
    };
  }

  // Guide error 17.8: type mismatch
  if (errorMessage.includes('Type mismatch') ||
      errorMessage.includes('type error')) {
    return {
      code: FHEErrorCode.TYPE_MISMATCH,
      title: 'Data type mismatch',
      description: 'The encrypted data type does not match what the contract expects',
      technicalDetails: errorMessage,
      solution: 'This is a developer error. Please report this issue.',
    };
  }

  // User rejected the signature/transaction
  if (errorMessage.includes('user rejected') ||
      errorMessage.includes('User denied') ||
      errorMessage.includes('rejected')) {
    return {
      code: FHEErrorCode.USER_REJECTED,
      title: 'Transaction rejected',
      description: 'You cancelled the transaction',
      technicalDetails: errorMessage,
    };
  }

  // Insufficient balance
  if (errorMessage.includes('insufficient funds') ||
      errorMessage.includes('insufficient balance')) {
    return {
      code: FHEErrorCode.INSUFFICIENT_FUNDS,
      title: 'Insufficient funds',
      description: 'You do not have enough ETH to pay for this transaction',
      technicalDetails: errorMessage,
      solution: 'Please add more ETH to your wallet. You can get Sepolia ETH from a faucet.',
    };
  }

  // Contract not deployed at the configured address
  if (errorMessage.includes('contract not deployed') ||
      errorMessage.includes('no code at address')) {
    return {
      code: FHEErrorCode.CONTRACT_NOT_DEPLOYED,
      title: 'Contract not found',
      description: 'The smart contract is not deployed at the expected address',
      technicalDetails: errorMessage,
      solution: 'Please deploy the contract first or check the contract address in your .env file.',
    };
  }

  // Unknown error fallback
  return {
    code: FHEErrorCode.UNKNOWN_ERROR,
    title: 'An error occurred',
    description: errorMessage.substring(0, 200),
    technicalDetails: errorMessage,
    solution: 'Please try again. If the issue persists, check the browser console for more details.',
  };
}

/** Logs error details in development mode for quicker debugging. */
export function logFHEError(error: FHEError, context?: string): void {
  if (import.meta.env.DEV) {
    console.group(`🔴 FHE Error${context ? ` - ${context}` : ''}`);
    console.error('Code:', error.code);
    console.error('Title:', error.title);
    console.error('Description:', error.description);
    if (error.technicalDetails) {
      console.error('Technical Details:', error.technicalDetails);
    }
    if (error.solution) {
      console.log('💡 Solution:', error.solution);
    }
    console.groupEnd();
  }
}
