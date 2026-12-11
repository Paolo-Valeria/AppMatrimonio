/**
 * Builds a link to one of the site's pages, honoring Vite's `base`.
 * The site is served from a sub-path on GitHub Pages (/AppMatrimonio/) and
 * from the root with a custom domain: hard-coded "/..." links would break.
 *
 * pageUrl('')          → '/AppMatrimonio/'          (home)
 * pageUrl('galleria/') → '/AppMatrimonio/galleria/'
 */
export function pageUrl(path: '' | 'prenotazioni/' | 'galleria/' | 'donazioni/' | 'AppAdmin/') {
  return `${import.meta.env.BASE_URL}${path}`
}
