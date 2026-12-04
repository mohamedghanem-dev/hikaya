import { manifest, icons, cleanSlug } from '../../_lib.js';
export const onRequestGet = ({ params }) => {
  const s = cleanSlug(params.slug), enc = encodeURIComponent(s);
  return manifest({
    id: `/g/${enc}/`, name: `هدية حكاية | ${s}`, short_name: 'هديتي', description: 'هديتك من حكاية',
    start_url: `/g/${enc}/`, scope: `/g/${enc}/`, theme_color: '#ff6fa1', background_color: '#fcd5de', icons: icons('gift'),
  });
};
