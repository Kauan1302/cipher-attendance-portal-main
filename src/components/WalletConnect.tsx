import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Wallet, LogOut } from "lucide-react";
import { toast } from "sonner";
import { getErrorCode, getErrorMessage } from "@/lib/fhe-errors";

interface WalletConnectProps {
  account: string;
  isConnected: boolean;
  onConnect: (address: string) => void;
  onDisconnect: () => void;
}

const WalletConnect = ({ account, isConnected, onConnect, onDisconnect }: WalletConnectProps) => {
  const [isConnecting, setIsConnecting] = useState(false);

  const connectWallet = async () => {
    if (typeof window.ethereum === "undefined") {
      toast.error("MetaMask not detected", {
        description: "Please install MetaMask to use this application",
      });
      return;
    }

    setIsConnecting(true);
    try {
      // Request account access
      const accounts = await window.ethereum.request<string[]>({
        method: "eth_requestAccounts",
      });

      // Check if connected to Sepolia
      const chainId = await window.ethereum.request<string>({ method: "eth_chainId" });
      const sepoliaChainId = "0xaa36a7"; // Sepolia chain ID

      if (chainId !== sepoliaChainId) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: sepoliaChainId }],
          });
        } catch (switchError: unknown) {
          const switchErrorCode = getErrorCode(switchError);
          if (switchErrorCode === 4902 || switchErrorCode === '4902') {
            toast.error("Network not available", {
              description: "Please add Sepolia network to MetaMask",
            });
          }
          setIsConnecting(false);
          return;
        }
      }

      onConnect(accounts[0]);
      toast.success("Wallet connected", {
        description: `Connected to ${accounts[0].substring(0, 6)}...${accounts[0].substring(38)}`,
      });
    } catch (error: unknown) {
      console.error("Error connecting wallet:", error);
      toast.error("Connection failed", {
        description: getErrorMessage(error) || "Failed to connect wallet",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    onDisconnect();
    toast.info("Wallet disconnected");
  };

  if (isConnected) {
    return (
      <Button
        onClick={disconnectWallet}
        variant="outline"
        className="gap-2"
      >
        <Wallet className="w-4 h-4" />
        {account.substring(0, 6)}...{account.substring(38)}
        <LogOut className="w-4 h-4" />
      </Button>
    );
  }

  return (
    <Button
      onClick={connectWallet}
      disabled={isConnecting}
      className="gap-2 bg-gradient-primary hover:shadow-glow-primary transition-all"
    >
      <Wallet className="w-4 h-4" />
      {isConnecting ? "Connecting..." : "Connect Wallet"}
    </Button>
  );
};

export default WalletConnect;
