import { Suspense } from 'react';
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import CarStockClient from './CarStockClient';

export const dynamic = 'force-dynamic';

type PageProps = {
  searchParams: Promise<{ car?: string }>;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

function extractFirstImage(row: {
  image_url?: string | null;
  images?: unknown;
}): string | null {
  if (typeof row.image_url === 'string' && row.image_url.startsWith('http')) {
    return row.image_url;
  }
  if (Array.isArray(row.images)) {
    const found = row.images.find(
      (item): item is string =>
        typeof item === 'string' && item.startsWith('http')
    );
    if (found) return found;
  }
  return null;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const defaultTitle = 'มธุรส รถมือสอง (MATUROD CAR CENTER) - รถคัดเกรดพร้อมขาย';
  const defaultDesc =
    'ศูนย์รวมรถยนต์มือสองคัดเกรด การันตีไม่มีชนหนัก จมน้ำ เลขไมล์แท้ ศรีเมืองรัชดา ธนบุรี โทร 082-853-3440, 094-226-4455';

  try {
    const params = await searchParams;
    const carParam = params?.car?.trim();

    if (!carParam || !supabaseUrl || !supabaseAnonKey) {
      return {
        title: defaultTitle,
        description: defaultDesc,
        openGraph: {
          title: defaultTitle,
          description: defaultDesc,
          images: ['/logo-maturod.png'],
        },
      };
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data } = await supabase
      .from('cars')
      .select(
        'id, car_code, brand, model, year, price, monthly_installment, color, mileage, image_url, images'
      )
      .or(`car_code.ilike.${carParam},id.eq.${carParam}`)
      .limit(1)
      .maybeSingle();

    if (!data) {
      return {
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
    const coverImage = extractFirstImage(data) || '/logo-maturod.png';

    return {
      title,
      description,
      openGraph: {
        title,
        description,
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
