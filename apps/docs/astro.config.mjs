// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import mermaid from 'astro-mermaid';
import { readFileSync } from 'node:fs';

const isProd = process.env.NODE_ENV === 'production';
const rootPkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf-8'));
const version = rootPkg.version;

// https://astro.build/config
export default defineConfig({
  site: 'https://scrape-dojo.com',

  integrations: [
      mermaid({
        theme: 'default',
        autoTheme: true,
      }),
      starlight({
          title: `Scrape Dojo v${version}`,
          description: 'Web Scraping Framework Documentation',
          logo: {
              src: './public/scrape-dojo-app-icon-64x64.png',
          },
          favicon: '/scrape-dojo-app-icon-64x64.png',
          social: [
              {
                  icon: 'github',
                  label: 'GitHub',
                  href: 'https://github.com/disane87/scrape-dojo',
              },
              {
                  icon: 'heart',
                  label: 'Sponsor',
                  href: 'https://github.com/sponsors/Disane87',
              },
          ],
          editLink: {
              baseUrl: 'https://github.com/disane87/scrape-dojo/edit/main/apps/docs/',
          },
          defaultLocale: 'de',
          locales: {
              de: {
                  label: 'Deutsch',
                  lang: 'de',
              },
              en: {
                  label: 'English',
                  lang: 'en',
              },
          },
          head: [
              {
                  tag: 'script',
                  content: `document.addEventListener('DOMContentLoaded',()=>{const a=document.querySelector('.site-title');if(a)a.href='/';var sel=document.querySelector('starlight-lang-select select');if(sel){sel.addEventListener('change',function(){var v=this.value;var lang=v.match(/^\\/(de|en)\\//);if(lang)localStorage.setItem('scrape-dojo-lang',lang[1]);});}});
(function(){var p=location.pathname;if(p==='/'||p==='/index.html')return;var s=localStorage.getItem('scrape-dojo-lang');var lang=s||((navigator.language||'').split('-')[0].toLowerCase()==='de'?'de':'en');if(lang==='en'&&p.startsWith('/de/')){location.replace(p.replace('/de/','/en/'));}else if(lang==='de'&&p.startsWith('/en/')){location.replace(p.replace('/en/','/de/'));}})();`,
              },
              ...(isProd ? [{
                  tag: 'script',
                  attrs: {
                      defer: true,
                      src: 'https://statistics.disane.dev/script.js',
                      'data-website-id': '59270b8d-22f0-4136-b596-ec0bf7d86e99',
                  },
              }] : []),
          ],
          customCss: ['./src/styles/global.css'],
          sidebar: [
              {
                  label: '🚀 Getting Started',
                  translations: {
                      de: '🚀 Erste Schritte',
                  },
                  items: [{ autogenerate: { directory: 'getting-started' } }],
              },
              {
                  label: '📖 User Guide',
                  translations: {
                      de: '📖 Benutzerhandbuch',
                  },
                  items: [{ autogenerate: { directory: 'user-guide' } }],
              },
              {
                  label: '💡 Examples',
                  translations: {
                      de: '💡 Beispiele',
                  },
                  items: [{ autogenerate: { directory: 'examples' } }],
              },
              {
                  label: '🔧 Developer Guide',
                  translations: {
                      de: '🔧 Entwicklerhandbuch',
                  },
                  items: [{ autogenerate: { directory: 'developer' } }],
              },
              {
                  label: '📋 Changelog',
                  slug: 'changelog',
              },
          ],
      }),
	],

  vite: {
    plugins: [tailwindcss()],
  },
});
