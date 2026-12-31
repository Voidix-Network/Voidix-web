import type { APIRoute } from 'astro';
import { metadata, type Meta } from '../data/site';

export const GET: APIRoute = ({ site }) => {
  const pages: Meta[] = Object.values(metadata);
  const urls = pages
    .filter((page) => !page.noindex)
    .map(({ path, updatedTime }) => {
      const lastmod = updatedTime ? `<lastmod>${updatedTime}</lastmod>` : '';
      return `  <url><loc>${new URL(path, site).href}</loc>${lastmod}</url>`;
    });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
