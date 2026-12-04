import { manifest, icons } from '../_lib.js';
export const onRequestGet = () => manifest({
  id: '/admin', name: 'Hikaya Admin | لوحة التحكم', short_name: 'Hikaya Admin', description: 'لوحة تحكم حكاية',
  start_url: '/admin', scope: '/admin', theme_color: '#4a1531', background_color: '#4a1531', icons: icons('admin'),
});
