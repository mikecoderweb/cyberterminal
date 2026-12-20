import { useEffect } from 'react';
import { SITE, pages } from './seoPages';

export { SITE, pages };

function set(selector: string, create: () => HTMLElement, attribute: string, value: string) {
  let element = document.head.querySelector(selector);
  if (!element) element = document.head.appendChild(create());
  element.setAttribute(attribute, value);
}

const meta = (name: string) => () => Object.assign(document.createElement('meta'), { name });

export function useSeo(pathname: string, language: string) {
  useEffect(() => {
    const path = pathname.replace(/(.)\/+$/, '$1');
    const known = pages[language as keyof typeof pages] ?? pages.uz;
    const page = known[path];
    document.title = page?.title ?? 'CyberTerminal';
    set('meta[name="description"]', meta('description'), 'content', page?.description ?? known['/'].description);
    set('meta[name="robots"]', meta('robots'), 'content', page ? 'index, follow' : 'noindex, follow');
    set('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', SITE + path);
  }, [pathname, language]);
}
