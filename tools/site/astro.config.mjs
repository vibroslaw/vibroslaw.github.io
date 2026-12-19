import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://piotrlichwala.com',
  integrations: [{
    name: 'music-routes',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        injectRoute({pattern: '/[...music]', entrypoint: './src/layouts/MusicPage.astro'});
        injectRoute({pattern: '/pracownia/[person]', entrypoint: './src/layouts/PlanPL.astro'});
        injectRoute({pattern: '/classroom/[person]', entrypoint: './src/layouts/PlanEN.astro'});
      }
    }
  }],
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', assets: 'vh/bundle', inlineStylesheets: 'never' },
  compressHTML: true,
  devToolbar: { enabled: false }
});
