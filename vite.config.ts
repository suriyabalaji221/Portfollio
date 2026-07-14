import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// Custom Vite plugin to resolve Windows Registry MIME type issues for JS/TS files in development
const mimeFixPlugin = () => ({
  name: 'mime-fix',
  configureServer(server: any) {
    server.middlewares.use((req: any, res: any, next: any) => {
      const url = req.url || '';
      const pathname = url.split('?')[0];
      
      const isJsLike = (p: string) => {
        return (
          p.endsWith('.js') ||
          p.endsWith('.mjs') ||
          p.endsWith('.ts') ||
          p.endsWith('.tsx') ||
          p.endsWith('.jsx') ||
          p.endsWith('.mts') ||
          p.endsWith('.cts') ||
          p.includes('/node_modules/.vite/deps/') ||
          p === '/@vite/client' ||
          p === '/@react-refresh' ||
          p.includes('/@id/') ||
          p.includes('virtual:')
        );
      };

      const originalSetHeader = res.setHeader;
      res.setHeader = function(name: string, value: any) {
        if (name.toLowerCase() === 'content-type' && typeof value === 'string') {
          if (value.startsWith('application/octet-stream')) {
            if (isJsLike(pathname)) {
              console.log(`[MIME FIX] setHeader url: ${url} (octet-stream -> javascript)`);
              value = 'application/javascript; charset=UTF-8';
            } else if (pathname.endsWith('.css')) {
              console.log(`[MIME FIX] setHeader url: ${url} (octet-stream -> css)`);
              value = 'text/css; charset=UTF-8';
            } else if (pathname.endsWith('.wasm')) {
              console.log(`[MIME FIX] setHeader url: ${url} (octet-stream -> wasm)`);
              value = 'application/wasm';
            } else {
              console.warn(`[MIME WARN] setHeader url: ${url} is served as application/octet-stream`);
            }
          }
        }
        return originalSetHeader.apply(this, [name, value]);
      };

      const originalWriteHead = res.writeHead;
      res.writeHead = function(statusCode: number, ...args: any[]) {
        const headers = args[args.length - 1];
        if (headers && typeof headers === 'object' && !Array.isArray(headers)) {
          for (const key of Object.keys(headers)) {
            if (key.toLowerCase() === 'content-type' && typeof headers[key] === 'string') {
              if (headers[key].startsWith('application/octet-stream')) {
                if (isJsLike(pathname)) {
                  console.log(`[MIME FIX] writeHead url: ${url} (octet-stream -> javascript)`);
                  headers[key] = 'application/javascript; charset=UTF-8';
                } else if (pathname.endsWith('.css')) {
                  console.log(`[MIME FIX] writeHead url: ${url} (octet-stream -> css)`);
                  headers[key] = 'text/css; charset=UTF-8';
                } else if (pathname.endsWith('.wasm')) {
                  console.log(`[MIME FIX] writeHead url: ${url} (octet-stream -> wasm)`);
                  headers[key] = 'application/wasm';
                } else {
                  console.warn(`[MIME WARN] writeHead url: ${url} is served as application/octet-stream`);
                }
              }
            }
          }
        }
        return originalWriteHead.apply(this, [statusCode, ...args]);
      };

      next();
    });
  }
});

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), mimeFixPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâ€”file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
