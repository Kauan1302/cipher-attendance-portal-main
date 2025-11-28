import { useState, useEffect } from "react";
import { Shield, Lock, Key } from "lucide-react";
import { toast } from "sonner";
import WalletConnect from "@/components/WalletConnect";
import AttendanceManager from "@/components/AttendanceManager";

const WALLET_ADDRESS_KEY = 'cipherAttendance_walletAddress';

const Index = () => {
  const [account, setAccount] = useState<string>("");
  const [isConnected, setIsConnected] = useState(false);

  // Attempt to auto-reconnect the wallet on page load
  useEffect(() => {
    const reconnectWallet = async () => {
      // Read any saved wallet address
      const savedAddress = localStorage.getItem(WALLET_ADDRESS_KEY);

      if (!savedAddress) return;

      // Ensure MetaMask is available
      if (!window.ethereum) {
        console.warn('[Wallet] MetaMask not found, clearing saved address');
        localStorage.removeItem(WALLET_ADDRESS_KEY);
        return;
      }

      try {
        // Query existing accounts without prompting the user
        const accounts = await window.ethereum.request({
          method: 'eth_accounts'
        });

        if (accounts && accounts.length > 0) {
          const currentAddress = accounts[0];

          // Confirm the current address matches what was stored
          if (currentAddress.toLowerCase() === savedAddress.toLowerCase()) {
            setAccount(currentAddress);
            setIsConnected(true);
            console.log('[Wallet] Auto-reconnected:', currentAddress);

            toast.success("Wallet reconnected", {
              description: `${currentAddress.slice(0, 6)}...${currentAddress.slice(-4)}`,
            });
          } else {
            // Clear the saved address when it does not match
            console.warn('[Wallet] Saved address mismatch, clearing');
            localStorage.removeItem(WALLET_ADDRESS_KEY);
          }
        } else {
          // No accounts are available, remove stored address
          console.warn('[Wallet] No accounts available, clearing saved address');
          localStorage.removeItem(WALLET_ADDRESS_KEY);
        }
      } catch (error) {
        console.error('[Wallet] Auto-reconnect failed:', error);
        localStorage.removeItem(WALLET_ADDRESS_KEY);
      }
    };

    reconnectWallet();
  }, []);

  // Listen for MetaMask account changes
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        // User disconnected all accounts
        handleDisconnect();
        toast.info("Wallet disconnected", {
          description: "Please reconnect your wallet",
        });
      } else if (accounts[0] !== account) {
        // User switched to another account
        const newAddress = accounts[0];
        setAccount(newAddress);
        localStorage.setItem(WALLET_ADDRESS_KEY, newAddress);

        toast.info("Account changed", {
          description: `Switched to ${newAddress.slice(0, 6)}...${newAddress.slice(-4)}`,
        });
      }
    };

    const handleChainChanged = (chainId: string) => {
      // Reload the app when the chain changes
      console.log('[Wallet] Chain changed to:', chainId);
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    // Cleanup listeners
    return () => {
      if (window.ethereum.removeListener) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, [account]);

  const handleConnect = (address: string) => {
    setAccount(address);
    setIsConnected(true);

    // Persist the address in localStorage
    localStorage.setItem(WALLET_ADDRESS_KEY, address);
    console.log('[Wallet] Connected and saved:', address);
  };

  const handleDisconnect = () => {
    setAccount("");
    setIsConnected(false);

    // Remove state from localStorage
    localStorage.removeItem(WALLET_ADDRESS_KEY);
    console.log('[Wallet] Disconnected and cleared from storage');
  };

  return (
    <div className="min-h-screen bg-gradient-dark text-foreground">
      {/* Header */}
      <header className="border-b border-border backdrop-blur-xl bg-card/30">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              CipherAttendance
            </h1>
          </div>
          <WalletConnect
            account={account}
            isConnected={isConnected}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
          />
        </div>
      </header>

      {/* Hero Section */}
      {!isConnected ? (
        <main className="container mx-auto px-4 py-20">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium">
              <Lock className="w-4 h-4" />
              Powered by Zama FHE Technology
            </div>
            
            <h2 className="text-5xl md:text-6xl font-bold leading-tight">
              Secure Attendance
              <br />
              <span className="bg-gradient-primary bg-clip-text text-transparent">
                On-Chain
              </span>
            </h2>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Track attendance with fully homomorphic encryption on Ethereum.
              Your data remains private while being verifiable on the blockchain.
            </p>

            <div className="grid md:grid-cols-3 gap-6 mt-12">
              <div className="p-6 rounded-lg bg-card border border-border hover:border-primary/50 transition-all">
                <Shield className="w-12 h-12 text-primary mb-4 mx-auto" />
                <h3 className="text-lg font-semibold mb-2">Fully Encrypted</h3>
                <p className="text-sm text-muted-foreground">
                  All attendance data is encrypted using FHE before submission
                </p>
              </div>
              
              <div className="p-6 rounded-lg bg-card border border-border hover:border-primary/50 transition-all">
                <Lock className="w-12 h-12 text-primary mb-4 mx-auto" />
                <h3 className="text-lg font-semibold mb-2">Private Queries</h3>
                <p className="text-sm text-muted-foreground">
                  Decrypt and view your data without exposing it on-chain
                </p>
              </div>
              
              <div className="p-6 rounded-lg bg-card border border-border hover:border-primary/50 transition-all">
                <Key className="w-12 h-12 text-primary mb-4 mx-auto" />
                <h3 className="text-lg font-semibold mb-2">Self-Sovereign</h3>
                <p className="text-sm text-muted-foreground">
                  Only you can access and decrypt your attendance records
                </p>
              </div>
            </div>

            <div className="pt-8">
              <p className="text-muted-foreground mb-4">
                Connect your wallet to get started
              </p>
              <div className="flex justify-center">
                <WalletConnect
                  account={account}
                  isConnected={isConnected}
                  onConnect={handleConnect}
                  onDisconnect={handleDisconnect}
                />
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main className="container mx-auto px-4 py-12">
          <AttendanceManager account={account} />
        </main>
      )}

      {/* Footer */}
      <footer className="border-t border-border mt-20 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Secured by Zama FHE • Deployed on Sepolia Testnet</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
