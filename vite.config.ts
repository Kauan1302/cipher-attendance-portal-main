import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { nodePolyfills } from "vite-plugin-node-polyfills";

// Vite plugin: ensure Relayer SDK resolves to the `/web` bundle
// Reference: FHE guide issue #9 (Vite projects must import /web)
function fixRelayerSDKPlugin() {
  return {
    name: 'fix-relayer-sdk',
    resolveId(id: string) {
      // Force @zama-fhe/relayer-sdk imports to resolve correctly
      if (id === '@zama-fhe/relayer-sdk/web') {
        return id;
      }
      return null;
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    nodePolyfills({
      // Include required Node.js polyfills (Relayer SDK depends on them)
      include: ['buffer', 'events', 'stream', 'util', 'crypto'],
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
    }),
    fixRelayerSDKPlugin()
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Dependency pre-bundling tweaks
  optimizeDeps: {
    exclude: ['@zama-fhe/relayer-sdk'],
    include: ['ethers', 'keccak', 'fetch-retry'],
    esbuildOptions: {
      // Target modern browsers for features such as BigInt
      target: 'esnext',
    },
  },
  // Build configuration
  build: {
    target: 'esnext',
    // Raise the chunk size warning threshold (Relayer SDK is large)
    chunkSizeWarningLimit: 2000,
    commonjsOptions: {
      include: [/keccak/, /fetch-retry/, /node_modules/],
      transformMixedEsModules: true,
    },
  },
  // Define globals
  define: {
    // Some Node.js libraries expect these globals
    'process.env': {},
    global: 'globalThis',
  },
}));
