import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'มธุรส รถบ้าน',
    short_name: 'มธุรส รถบ้าน',
    description: 'ระบบจัดการสต็อกรถยนต์และสำนักงาน',
    start_url: '/office',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#581c87',
    icons: [
      {
        src: '/logo-maturod.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/logo-maturod.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
