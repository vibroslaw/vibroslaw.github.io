import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://piotrlichwala.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', assets: 'vh/bundle', inlineStylesheets: 'never' },
  compressHTML: true,
  devToolbar: { enabled: false }
});
