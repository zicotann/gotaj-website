import { defineConfig } from 'astro/config';

// Adds the click-to-edit script to staging. The live build never gets it. See docs/editor.md.
const siteEditor = {
  name: 'site-editor',
  hooks: {
    'astro:config:setup': ({ injectScript, updateConfig }) => {
      if (process.env.SITE_EDITOR !== '1') return;
      injectScript('page', "import '/src/editor/page.ts';");
      updateConfig({ devToolbar: { enabled: false } }); // it would cover the editor's bar
    },
    // `npm run editor`: the dev server saves to the files on this computer
    'astro:server:setup': async ({ server, logger }) => {
      if (process.env.SITE_EDITOR !== '1') return;
      const { localEditor, localComments, LOCAL_PASSCODE } = await server.ssrLoadModule('/src/editor/local.ts');
      server.middlewares.use('/api/editor', localEditor);
      server.middlewares.use('/api/comments', localComments);
      logger.info(`Passcode for local editing: ${LOCAL_PASSCODE}`);
    },
  },
};

export default defineConfig({
  site: 'https://www.gotaj.com',
  integrations: [siteEditor],
});
