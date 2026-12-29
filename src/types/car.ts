export interface CarItem {
  id: string;
  title: string;
  brand?: string;
  model?: string;
  year?: number | string;
    registration_year?: number | string | null;

  price: number;
  discount_price?: number | null;
  mileage?: number | string;
  status?: string;
  image_url?: string;
  description?: string;
internal_docs?: { name: string; url: string }[];

  
}

export function formatBaht(value: number | string | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "0";
  return num.toLocaleString("th-TH");
}