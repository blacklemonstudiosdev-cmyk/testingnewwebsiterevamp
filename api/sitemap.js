// /sitemap.xml: lists every page on blacklemonstudios.com.au, built from the same folder scan as
// /api/products, so a new product folder or blog appears here automatically.
const SITE = 'https://blacklemonstudios.com.au';
module.exports = function handler(req, res) {
  let data = { products: [], blogs: [] };
  try { data = require('./products').buildData(); } catch (e) {}
  const key = s => encodeURIComponent(String(s).toLowerCase().replace(/\s+/g, '-'));
  const urls = ['/', '/products', '/blogs', '/about', '/feedback']
    .concat((data.products || []).map(p => '/' + p.slug))
    .concat((data.blogs || []).map(b => '/blogs/' + key(b.slug)));
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(u => '  <url><loc>' + SITE + u + '</loc></url>').join('\n') + '\n</urlset>\n';
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
  res.end(xml);
};
