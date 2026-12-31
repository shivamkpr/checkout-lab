import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import * as words from './src/brand.js';

const fonts = ['besley', 'libre-franklin'].map(name =>
  readFileSync(`node_modules/@fontsource-variable/${name}/LICENSE`, 'utf8'));

// Fill in the name, title and address from one place.
const names = {
  name: 'names',
  transformIndexHtml: html => html.replace(/\{(\w+)\}/g, (_, key) => words[key]),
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
  plugins: [names, viteSingleFile(), inlineLicenses],
  build: { license: true },
});
