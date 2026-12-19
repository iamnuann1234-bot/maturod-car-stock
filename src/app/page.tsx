import { Suspense } from 'react';
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import CarStockClient from './CarStockClient';

type PageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const SITE_URL = 'https://vercel.app';

function extractFirstImage(row: {
  image_url?: string | null;
  images?: unknown;
}): string | null {
  if (typeof row.image_url === 'string' && row.image_url.startsWith('http')) {
    return row.image_url.trim();
  }

  let list: unknown[] = [];
  if (Array.isArray(row.images)) {
    list = row.images;
  } else if (typeof row.images === 'string' && row.images.trim()) {
    try {
      const parsed = JSON.parse(row.images);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = row.images.split(',').map((s) => s.trim());
    }
  }

  const found = list.find(
    (item): item is string =>
      typeof item === 'string' && item.trim().startsWith('http')
  );
  return found ? found.trim() : null;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const defaultTitle = 'มธุรส รถมือสอง (MATUROD CAR CENTER) - รถคัดเกรดพร้อมขาย';
  const defaultDesc =
    'ศูนย์รวมรถยนต์มือสองคัดเกรด การันตีไม่มีชนหนัก จมน้ำ เลขไมล์แท้ ศรีเมืองรัชดา ธนบุรี โทร 082-853-3440, 094-226-4455';

  try {
    const params = await searchParams;
    const rawCar = params?.car;
    const carParam = Array.isArray(rawCar) ? rawCar[0]?.trim() : rawCar?.trim();

    if (!carParam || !supabaseUrl || !supabaseAnonKey) {
      return {
        metadataBase: new URL(SITE_URL),
        title: defaultTitle,
        description: defaultDesc,
        openGraph: {
          title: defaultTitle,
          description: defaultDesc,
          images: [`${SITE_URL}/logo-maturod.png`],
        },
      };
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        carParam
      );

    let query = supabase
      .from('cars')
      .select(
        'id, car_code, brand, model, year, price, monthly_installment, color, mileage, image_url, images'
      );

    if (isUuid) {
      query = query.eq('id', carParam);
    } else {
      query = query.ilike('car_code', carParam);
    }

    const { data } = await query.limit(1).maybeSingle();

    if (!data) {
      return {
        metadataBase: new URL(SITE_URL),
        title: defaultTitle,
        description: defaultDesc,
      };
    }

    const priceStr =
      typeof data.price === 'number' && data.price > 0
        ? `ราคา ${data.price.toLocaleString('th-TH')} บาท`
        : 'สอบถามราคา';
    const instStr =
      typeof data.monthly_installment === 'number' &&
      data.monthly_installment > 0
        ? ` | ผ่อน ~${data.monthly_installment.toLocaleString('th-TH')} บ./ด.`
        : '';
    const codePrefix = data.car_code ? `[${data.car_code}] ` : '';

    const title = `${codePrefix}${data.brand} ${data.model} ปี ${data.year} (${priceStr})`;
    const description = `${priceStr}${instStr} • สี${data.color || '-'} • มธุรส รถมือสอง โทร 082-853-3440, 094-226-4455`;
    const coverImage =
      extractFirstImage(data) || `${SITE_URL}/logo-maturod.png`;

    return {
      metadataBase: new URL(SITE_URL),
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${SITE_URL}/?car=${encodeURIComponent(carParam)}`,
        siteName: 'มธุรส รถมือสอง (MATUROD CAR CENTER)',
        type: 'website',
        images: [
          {
            url: coverImage,
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [coverImage],
      },
    };
  } catch {
    return {
      metadataBase: new URL(SITE_URL),
      title: defaultTitle,
      description: defaultDesc,
    };
  }
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-purple-50" />}>
      <CarStockClient />
    </Suspense>
  );
}
