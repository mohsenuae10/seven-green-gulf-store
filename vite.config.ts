import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode, isSsrBuild }) => ({
  define: {
    // Photo resizing exists only on Vercel (see src/lib/image.ts).
    "import.meta.env.VITE_RESIZE_IMAGES": JSON.stringify(process.env.VERCEL ? "1" : ""),
  },
  // The build step that writes the static pages needs the list of code files.
  build: isSsrBuild ? { copyPublicDir: false } : { manifest: true },
  // Bundle everything for that step: some libraries are not loadable by Node directly.
  ssr: { noExternal: true },
  server: {
    host: "::",
    port: 8080,
    historyApiFallback: true, // يسمح بإرجاع index.html لأي مسار (SPA fallback)
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
