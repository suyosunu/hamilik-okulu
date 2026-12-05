/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { assistantPlugin } from './server/assistant';
import { remotePlugin } from './server/remote';

export default defineConfig(({ mode }) => {
  // ANTHROPIC_API_KEY ortamdan ya da .env.local'dan okunur; VITE_ öneki olmadığı için tarayıcıya gönderilmez.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    // iPad kumandası için yerel ağa açık; dışarıdan gelen istekleri remotePlugin'in kapısı denetler
    // (özellik kapalıyken ya da anahtarsız 403). Kapı her şeyden önce çalışsın diye eklenti sırası önemli.
    // .ts.net: Tailscale Serve üzerinden gelen istekler (bilgisayarın Tailscale adı)
    server: { host: true, allowedHosts: ['.ts.net'] },
    plugins: [remotePlugin(), react(), assistantPlugin(env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY)],
    build: { rollupOptions: { input: { main: 'index.html', remote: 'remote.html', sunum: 'sunum.html' } } },
    test: {
      environment: 'node', // DOM gereken testler: // @vitest-environment jsdom
      // Strudel paketleri Vite üzerinden yüklensin (Node'un kendisi @strudel/core'u yükleyemiyor).
      // YZ parçasının her adımı testte Strudel'in kendi transpiler'ı ve çekirdeğiyle değerlendirilir.
      server: { deps: { inline: [/@strudel\//] } },
    },
  };
});
