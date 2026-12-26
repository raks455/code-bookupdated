import { createReadStream, existsSync, globSync, readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Serves the fonts and image decoders that pdf.js loads while it draws a page. */
function pdfAssets(): Plugin {
  const root = "node_modules/pdfjs-dist/";
  const types: Record<string, string> = { js: "text/javascript", wasm: "application/wasm" };
  return {
    name: "pdf-assets",
    configureServer(server) {
      server.middlewares.use("/pdfjs", (req, res, next) => {
        const file = (req.url ?? "").split("?")[0]!.slice(1);
        if (!/^(cmaps|iccs|standard_fonts|wasm)\/[\w.-]+$/.test(file) || !existsSync(root + file)) return next();
        res.setHeader("Content-Type", types[file.split(".").at(-1)!] ?? "application/octet-stream");
        createReadStream(root + file).pipe(res);
      });
    },
    generateBundle() {
      for (const file of globSync("{cmaps,iccs,standard_fonts,wasm}/*", { cwd: root })) {
        const name = file.replaceAll("\\", "/");
        this.emitFile({ type: "asset", fileName: `pdfjs/${name}`, source: readFileSync(root + name) });
      }
    },
  };
}

export default defineConfig({
  root: "client",
  plugins: [react(), pdfAssets()],
  build: { outDir: "../dist/client", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:4000" } },
});
