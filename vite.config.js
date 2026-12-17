import { defineConfig } from 'vite';

// Content Security Policy injected into the production build only.
// (Vite's dev server injects inline styles for HMR, so it is not applied in dev.)
// Keep in sync with public/_headers, which is what the host should actually serve.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "form-action 'self' mailto:",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

const cspMeta = {
  name: 'inject-csp-meta',
  apply: 'build',
  transformIndexHtml(html) {
    return html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`
    );
  },
};

export default defineConfig({
  plugins: [cspMeta],
  server: {
    port: 4012,
    strictPort: true,
    host: '127.0.0.1',
  },
  preview: {
    port: 4012,
    strictPort: true,
    host: '127.0.0.1',
  },
});
