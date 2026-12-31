import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import * as words from './src/brand.js';
import { doors } from './src/doors.js';

const fonts = ['besley', 'libre-franklin'].map(name =>
  readFileSync(`node_modules/@fontsource-variable/${name}/LICENSE`, 'utf8'));

// Fill in the name, title and address from one place.
const fill = (html, words) => html.replace(/\{(\w+)\}/g, (_, key) => words[key]);
const names = { name: 'names', transformIndexHtml: html => fill(html, words) };

// Add the small pages that give each case and tool its own link preview.
const entrances = {
  name: 'entrances',
  generateBundle() {
    const html = readFileSync('index.html', 'utf8');
    for (const [id, door] of Object.entries(doors)) {
      const source = fill(html, { ...words, ...door, site: `${words.site}${id}/` }).replace(/<body>.*<\/body>/s, `<body style="background: #f7f6f1">
    <script>location.replace('../' + (location.hash || '#${id}'));</script>
    <noscript><a href="../#${id}">${door.title}</a></noscript>
  </body>`);
      this.emitFile({ type: 'asset', fileName: `${id}/index.html`, source });
    }
  },
};

// Keep dependency notices with the HTML when someone shares just that one file.
const inlineLicenses = {
  name: 'inline-licenses',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const license = '.vite/license.md';
      const notices = [Buffer.from(bundle[license].source).toString('utf8'), ...fonts].join('\n\n');
      const html = bundle['index.html'];
      html.source = String(html.source).replace('</body>', () =>
        '<!--\n' + notices.replaceAll('--', '- -') + '\n-->\n</body>');
      delete bundle[license];
    },
  },
};

export default defineConfig({
  base: './',
  plugins: [names, viteSingleFile(), inlineLicenses, entrances],
  build: { license: true },
});
