import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Eye, Loader2, AlertCircle, Zap } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { initializeFHE, getFHEInstance, type FheInstance } from "@/lib/fhe";
import { getContract, getReadOnlyContract, isContractDeployed } from "@/lib/contract";
import { parseFHEError, logFHEError, getErrorCode, getErrorMessage } from "@/lib/fhe-errors";
import { userDecryptHandleBytes32 } from "@fhevm/mock-utils";

interface AttendanceManagerProps {
  account: string;
}

const AttendanceManager = ({ account }: AttendanceManagerProps) => {
  const [days, setDays] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isQuerying, setIsQuerying] = useState(false);
  const [totalAttendance, setTotalAttendance] = useState<number | null>(null);
  const [fheInstance, setFheInstance] = useState<FheInstance | null>(null);
  const [isFHEReady, setIsFHEReady] = useState(false);
  const [isContractReady, setIsContractReady] = useState(false);
  const [chainId, setChainId] = useState<string>("");
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false);

  // Check which network the connected wallet uses
  useEffect(() => {
    const checkNetwork = async () => {
      if (!window.ethereum || !account) return;

      try {
        const currentChainId = await window.ethereum.request<string>({
          method: 'eth_chainId'
        });
        setChainId(currentChainId);

        const SEPOLIA_CHAIN_ID = '0xaa36a7'; // 11155111
        const isCorrect = currentChainId === SEPOLIA_CHAIN_ID;
        setIsCorrectNetwork(isCorrect);

        if (!isCorrect) {
          toast.error("Wrong Network!", {
            description: `Please switch to Sepolia Testnet in MetaMask. Current: ${parseInt(currentChainId, 16)}`,
            duration: 10000,
          });
        }
      } catch (error: unknown) {
        console.error('[Network] Failed to check chain:', error);
      }
    };

    checkNetwork();

    // Listen for chain switches
    if (window.ethereum) {
      const handleChainChanged = (newChainId: string) => {
        console.log('[Network] Chain changed to:', newChainId);
        setChainId(newChainId);
        setIsCorrectNetwork(newChainId === '0xaa36a7');
        window.location.reload();
      };

      window.ethereum.on('chainChanged', handleChainChanged);
      return () => {
        if (window.ethereum.removeListener) {
          window.ethereum.removeListener('chainChanged', handleChainChanged);
        }
      };
    }
  }, [account]);

  // Initialize the FHE SDK lazily after the wallet connects
  useEffect(() => {
    if (account && !fheInstance) {
      const initFHE = async () => {
        try {
          toast.info("Initializing FHE SDK...", {
            description: "Loading cryptographic libraries",
          });

          const instance = await initializeFHE();
          setFheInstance(instance);
          setIsFHEReady(true);

          toast.success("FHE SDK ready", {
            description: "Secure encryption is now available",
          });

          // Make sure the contract exists on-chain
          const deployed = await isContractDeployed();
          setIsContractReady(deployed);

          if (!deployed) {
            toast.warning("Contract not deployed", {
              description: "Please deploy the contract first",
            });
          }
        } catch (error: unknown) {
          console.error("FHE initialization error:", error);
          const fheError = parseFHEError(error);
          logFHEError(fheError, "FHE Initialization");

          toast.error(fheError.title, {
            description: fheError.description,
          });
        }
      };

      initFHE();
    }
  }, [account, fheInstance]);

  const handleAddAttendance = async () => {
    if (!days || isNaN(Number(days)) || Number(days) <= 0) {
      toast.error("Invalid input", {
        description: "Please enter a valid positive number of days",
      });
      return;
    }

    if (!fheInstance || !isFHEReady) {
      toast.error("FHE not ready", {
        description: "Please wait for encryption system to initialize",
      });
      return;
    }

    if (!isContractReady) {
      toast.error("Contract not deployed", {
        description: "Please deploy the contract first",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const daysNum = Number(days);

      // Step 1: create an encrypted input
      toast.info("Encrypting data...", {
        description: "Generating FHE encrypted input",
      });

      // Fetch the deployed contract address
      const contract = await getContract();
      const contractAddress = await contract.getAddress();

      // Build the encrypted input (euint16 range 0-65535)
      const input = fheInstance.createEncryptedInput(contractAddress, account);
      input.add16(BigInt(daysNum)); // add16 matches the euint16 type in the contract

      // Step 2: generate the ZK proof and encrypted handle
      toast.info("Generating proof...", {
        description: "Creating zero-knowledge proof",
      });

      const encryptedInput = await input.encrypt();
      const { handles, inputProof } = encryptedInput;

      console.log('[FHE] Encrypted handle:', handles[0]);
      console.log('[FHE] Input proof length:', inputProof.length);

      // Step 3: submit to the smart contract
      toast.info("Submitting transaction...", {
        description: "Calling addAttendance on contract",
      });

      const tx = await contract.addAttendance(handles[0], inputProof);

      toast.info("Waiting for confirmation...", {
        description: "Transaction submitted, waiting for mining",
      });

      const receipt = await tx.wait();

      console.log('[FHE] Transaction receipt:', receipt);

      toast.success("Attendance added successfully", {
        description: `Added ${days} encrypted day(s) to your record`,
      });

      setDays("");

      // Automatically refresh the displayed total
      setTimeout(() => {
        handleQueryAttendance();
      }, 1000);

    } catch (error: unknown) {
      console.error("Error adding attendance:", error);
      const fheError = parseFHEError(error);
      logFHEError(fheError, "Add Attendance");

      toast.error(fheError.title, {
        description: fheError.description,
      });

      // Show the recommended solution if available
      if (fheError.solution) {
        setTimeout(() => {
          toast.info("Suggestion", {
            description: fheError.solution,
          });
        }, 1000);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQueryAttendance = async () => {
    if (!fheInstance || !isFHEReady) {
      toast.error("FHE not ready", {
        description: "Please wait for encryption system to initialize",
      });
      return;
    }

    if (!isContractReady) {
      toast.error("Contract not deployed", {
        description: "Please deploy the contract first",
      });
      return;
    }

    setIsQuerying(true);

    try {
      // Step 1: fetch the encrypted handle from the contract
      toast.info("Querying on-chain data...", {
        description: "Retrieving encrypted attendance handle",
      });

      const contract = await getContract();
      const contractAddress = await contract.getAddress();

      // Call getMyTotalHandle() to read the ciphertext handle
      const handle = await contract.getMyTotalHandle();

      console.log('[FHE] Retrieved handle:', handle);

      // Step 2: detect the absence of records (0x0 handle)
      const zeroHandle = '0x0000000000000000000000000000000000000000000000000000000000000000';
      if (handle === zeroHandle) {
        toast.info("No records found", {
          description: "You have no attendance records yet",
        });
        setTotalAttendance(0);
        setIsQuerying(false);
        return;
      }

      // Step 3: decrypt locally via the FHE SDK
      toast.info("Decrypting data...", {
        description: "Processing with user's private key (EIP-712)",
      });

      // Grab an injected provider for signing
      const provider = new (await import('ethers')).BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Build the EIP-712 signature and decrypt with the FHE instance
      const decryptedResults = await userDecryptHandleBytes32(
        fheInstance,
        [{ handleBytes32: handle, contractAddress }],
        signer
      );

      const decryptedValue = decryptedResults[handle] ?? decryptedResults[handle.toLowerCase()];
      if (decryptedValue === undefined) {
        throw new Error("Failed to decrypt attendance value");
      }

      console.log('[FHE] Decrypted value:', decryptedValue);

      const totalDays = Number(decryptedValue);
      setTotalAttendance(totalDays);

      toast.success("Data decrypted successfully", {
        description: `Your total attendance: ${totalDays} days`,
      });

    } catch (error: unknown) {
      console.error("Error querying attendance:", error);
      const fheError = parseFHEError(error);
      logFHEError(fheError, "Query Attendance");

      toast.error(fheError.title, {
        description: fheError.description,
      });

      // Show the recommended solution if available
      if (fheError.solution) {
        setTimeout(() => {
          toast.info("Suggestion", {
            description: fheError.solution,
          });
        }, 1000);
      }
    } finally {
      setIsQuerying(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2">Attendance Dashboard</h2>
        <p className="text-muted-foreground">
          Manage your encrypted attendance records on Sepolia
        </p>
      </div>

      {/* Network warning */}
      {!isCorrectNetwork && chainId && (
        <Alert className="bg-red-500/10 border-red-500">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <AlertDescription className="space-y-3">
            <div>
              <span className="font-medium text-red-500">⚠️ Wrong Network!</span>
              <p className="mt-1">
                You are connected to <strong>Chain ID {parseInt(chainId, 16)}</strong> (0x{chainId.slice(2)}).
              </p>
              <p className="mt-1">
                This app requires <strong>Sepolia Testnet (Chain ID 11155111)</strong>.
              </p>
            </div>
            <Button
              onClick={async () => {
                if (!window.ethereum) return;
                try {
                  await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: '0xaa36a7' }],
                  });
                  toast.success("Network switched", {
                    description: "Successfully switched to Sepolia",
                  });
                } catch (error: unknown) {
                  console.error('[Network] Switch failed:', error);
                  const errorCode = getErrorCode(error);
                  if (errorCode === 4902 || errorCode === '4902') {
                    toast.error("Network not found", {
                      description: "Please add Sepolia network to MetaMask manually",
                    });
                  } else {
                    toast.error("Failed to switch", {
                      description: getErrorMessage(error) || "Please switch manually in MetaMask",
                    });
                  }
                }
              }}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              Switch to Sepolia
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* FHE status notice */}
      {isFHEReady ? (
        <Alert className="bg-card border-green-500/50">
          <Zap className="h-4 w-4 text-green-500" />
          <AlertDescription className="text-sm">
            <span className="font-medium text-green-500">FHE Encryption Ready</span> - All operations use Zama FHE technology for complete privacy.
            {!isContractReady && " (Contract not deployed - please deploy first)"}
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="bg-card border-yellow-500/50">
          <Loader2 className="h-4 w-4 text-yellow-500 animate-spin" />
          <AlertDescription className="text-sm">
            <span className="font-medium text-yellow-500">Initializing FHE SDK...</span> Loading cryptographic libraries
          </AlertDescription>
        </Alert>
      )}

      <Alert className="bg-card border-border">
        <AlertCircle className="h-4 w-4 text-primary" />
        <AlertDescription className="text-sm">
          Your attendance data is encrypted before submission and only you can decrypt it. All operations are private and secure.
        </AlertDescription>
      </Alert>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Add Attendance Card */}
        <Card className="p-6 bg-card border-border hover:border-primary/50 transition-all">
          <div className="flex items-center gap-2 mb-4">
            <Plus className="w-5 h-5 text-primary" />
            <h3 className="text-xl font-semibold">Add Attendance</h3>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="days">Number of Days</Label>
              <Input
                id="days"
                type="number"
                placeholder="Enter days to add"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                min="1"
                className="bg-background border-input"
              />
              <p className="text-xs text-muted-foreground">
                This value will be encrypted with FHE before submission
              </p>
            </div>

            <Button
              onClick={handleAddAttendance}
              disabled={isSubmitting || !days || !isCorrectNetwork}
              className="w-full bg-gradient-primary hover:shadow-glow-primary transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Submit Encrypted
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* View Attendance Card */}
        <Card className="p-6 bg-card border-border hover:border-primary/50 transition-all">
          <div className="flex items-center gap-2 mb-4">
            <Eye className="w-5 h-5 text-primary" />
            <h3 className="text-xl font-semibold">View Total Attendance</h3>
          </div>

          <div className="space-y-4">
            {totalAttendance !== null ? (
              <div className="p-6 bg-background rounded-lg border border-border text-center">
                <p className="text-sm text-muted-foreground mb-2">
                  Your Total Attendance
                </p>
                <p className="text-4xl font-bold text-primary">
                  {totalAttendance}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  days (decrypted locally)
                </p>
              </div>
            ) : (
              <div className="p-6 bg-background rounded-lg border border-dashed border-border text-center">
                <p className="text-sm text-muted-foreground">
                  Query and decrypt your attendance data
                </p>
              </div>
            )}

            <Button
              onClick={handleQueryAttendance}
              disabled={isQuerying || !isCorrectNetwork}
              variant="outline"
              className="w-full"
            >
              {isQuerying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Decrypting...
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 mr-2" />
                  Query & Decrypt
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Retrieves encrypted handle and decrypts via FHE Relayer
            </p>
          </div>
        </Card>
      </div>

      {/* Technical Details */}
      <Card className="p-6 bg-card/50 border-border">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-primary" />
          How It Works
        </h3>
        <div className="grid md:grid-cols-2 gap-4 text-sm text-muted-foreground">
          <div>
            <p className="font-medium text-foreground mb-2">Adding Attendance:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Input encrypted with Zama FHE Relayer SDK</li>
              <li>ZK proof generated for verification</li>
              <li>Transaction submitted to smart contract</li>
              <li>ACL permissions configured via FHE.allowThis</li>
            </ol>
          </div>
          <div>
            <p className="font-medium text-foreground mb-2">Querying Attendance:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Retrieve encrypted handle from contract</li>
              <li>Verify handle is not 0x0 (no records)</li>
              <li>Decrypt locally using FHE Relayer SDK</li>
              <li>Display decrypted result to user</li>
            </ol>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AttendanceManager;
