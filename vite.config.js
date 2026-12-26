import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Keep dependency notices with the HTML when someone shares just that one file.
const inlineLicenses = {
  name: 'inline-licenses',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const license = '.vite/license.md';
      const notices = Buffer.from(bundle[license].source).toString('utf8');
      const html = bundle['index.html'];
      html.source = String(html.source).replace('</body>', () =>
        '<!--\n' + notices.replaceAll('--', '- -') + '\n-->\n</body>');
      delete bundle[license];
    },
  },
};

export default defineConfig({
  base: './',
  plugins: [viteSingleFile(), inlineLicenses],
  build: { license: true },
});
