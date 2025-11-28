/// <reference types="vite/client" />

type EthereumRequestArguments = {
  method: string;
  params?: readonly unknown[];
};

interface EthereumProvider {
  request: <T = unknown>(args: EthereumRequestArguments) => Promise<T>;
  on: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
  isMetaMask?: boolean;
}

interface Window {
  ethereum?: EthereumProvider;
}
