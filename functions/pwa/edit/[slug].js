import { manifest, icons, cleanSlug } from '../../_lib.js';
export const onRequestGet = ({ params }) => {
  const s = cleanSlug(params.slug), enc = encodeURIComponent(s);
  return manifest({
    id: `/g/${enc}/admin/`, name: `تعديل هديتي | ${s}`, short_name: 'تعديل هديتي', description: 'لوحة تعديل هديتك في حكاية',
    start_url: `/g/${enc}/admin/`, scope: `/g/${enc}/admin/`, theme_color: '#ffc933', background_color: '#fff5dc', icons: icons('edit'),
  });
};
