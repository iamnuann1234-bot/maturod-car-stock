'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const stockSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const stockSupabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const unlockSupabase =
  stockSupabaseUrl && stockSupabaseAnonKey
    ? createClient(stockSupabaseUrl, stockSupabaseAnonKey)
    : null;


type CarStatus = 'available' | 'reserved' | 'sold';

interface Car {
  id: string;
    view_count?: number | null;

  car_code?: string;
  body_type?: string;
  brand: string;
  model: string;
  year: number;
    registration_year?: number | null;

  color: string;
  mileage?: number | null;
  price?: number | null;
    discount_price?: number | null;

  monthly_installment?: number | null;
  transmission: string;
  fuel: string;
  plate: string;
  status: CarStatus;
  note?: string | null;
  image_url?: string | null;
  images?: string[] | string | null;
  created_at?: string;
    internal_docs?: InternalDocItem[] | null;

}

interface PromoConfig {
  sideLabel: string;
  headline: string;
  title: string;
  description: string;
  perks: string[];
  imageUrl: string;
}
type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

interface BookingItem {
  id: string;
  car_id?: string | null;
  car_code?: string | null;
  car_title: string;
  car_price?: number | null;
  customer_name: string;
  customer_phone: string;
  visit_date: string;
  visit_slot: string;
  sales_person: string;
  booking_note?: string | null;
  status: BookingStatus;
  created_at: string;
}

const BOOKING_STATUS_LABEL: Record<
  BookingStatus,
  { text: string; badge: string }
> = {
  pending: {
    text: 'รอติดต่อกลับ',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  confirmed: {
    text: 'ยืนยันนัดแล้ว',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  completed: {
    text: 'เข้ามาดูรถแล้ว',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  cancelled: {
    text: 'ยกเลิกนัด',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
  },
};

function formatNumberTH(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return num.toLocaleString('th-TH');
}

function formatPriceBaht(val: unknown, fallback = 'สอบถามราคา'): string {
  const formatted = formatNumberTH(val);
  return formatted !== null ? `${formatted} บาท` : fallback;
}

function formatMileageKm(val: unknown, fallback = '-'): string {
  const formatted = formatNumberTH(val);
  return formatted !== null ? `${formatted} กม.` : fallback;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

const ADMIN_PASSCODE =
  process.env.NEXT_PUBLIC_ADMIN_PASSCODE || 'maturod2026';
const AUTH_STORAGE_KEY = 'maturod_stock_admin_auth_v1';
const LOCAL_CARS_STORAGE_KEY = 'maturod_car_stock_items_v1';

const CAR_DETAILS_TEMPLATE = `🚩 รายละเอียดรถยนต์ (Car Details)
- กระจกไฟฟ้า / ปรับไฟฟ้า
- เบรก ABS
- ถุงลม(Airbag) 2 ใบ
- เครื่องเสียงเดิมจากศูนย์ จอDVD ระบบสัมผัส AUX USB
- บลูทูธ
- ล้อแม็กซ์ ขอบ16" พร้อมยางใหม่ ทั้ง 4 เส้น
- ไฟตัดหมอก / ไฟเลี้ยวกระจกมองข้าง
- กุญแจรีโมท / กันขโมย
- เบาะผ้าสีเทาใหม่สะอาด ไม่ขาดไม่ย่น
- แม็กไลเนอร์
- กันชนท้าย
- กุญแจสำรอง อุปกรณ์ติดรถครบ`;

const DEALER_INFO = {
  brandName: 'MATUROD CAR CENTER',
  shopName: 'มธุรส รถมือสอง',
  location:
    'ศูนย์รถยนต์ศรีเมืองรัชดา 620 แขวงบุคคโล เขตธนบุรี กรุงเทพมหานคร 10600',
  mapsUrl: 'https://goo.gl/maps/5wvCSerufhJEWjhu9',
  mapEmbedUrl:
    'https://maps.google.com/maps?q=%E0%B8%A8%E0%B8%B9%E0%B8%99%E0%B8%A2%E0%B9%8C%E0%B8%A3%E0%B8%96%E0%B8%A2%E0%B8%99%E0%B8%95%E0%B9%8C%E0%B8%A8%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%87%E0%B8%A3%E0%B8%B1%E0%B8%8A%E0%B8%94%E0%B8%B2%20620%20%E0%B8%98%E0%B8%99%E0%B8%9A%E0%B8%B8%E0%B8%A3%E0%B8%B5%20%E0%B8%81%E0%B8%A3%E0%B8%B8%E0%B8%87%E0%B9%80%E0%B8%97%E0%B8%9E%E0%B8%AF%2010600&t=&z=16&ie=UTF8&iwloc=&output=embed',
  openHours: 'เปิดบริการทุกวัน 09:00 - 18:00 น.',
  phones: [
    {
      name: 'แบงค์',
      display: '082-853-3440',
      href: 'tel:0828533440',
    },
    {
      name: 'กอล์ฟ',
      display: '094-226-4455',
      href: 'tel:0942264455',
    },
  ],
  lineUrl: 'https://line.me/R/ti/p/%40vti8706t',
  facebookUrl: 'https://www.facebook.com/maturodcar',
  logoSrc: '/logo-maturod.png',
};

const DEFAULT_PROMO: PromoConfig = {
  sideLabel: 'โปรแจกแก้ว',
  headline: 'โปรโมชันพิเศษ! ออกรถวันนี้ แถมฟรีแก้วน้ำที่ระลึก MATUROD CAR CENTER',
  title: 'โปรโมชันแจกแก้วน้ำที่ระลึก',
  description:
    'ออกรถกับ มธุรส รถมือสอง วันนี้ รับฟรีทันที! แก้วน้ำเก็บความเย็นดีไซน์พิเศษจากทางร้าน (ของมีจำนวนจำกัด)',
  perks: [
    'แถมฟรี! แก้วน้ำที่ระลึก MATUROD CAR CENTER สำหรับลูกค้าที่ออกรถ',
    'ออกรถง่าย จัดไฟแนนซ์ได้ทุกอาชีพ อนุมัติไว',
    'บริการตรวจเช็กสภาพและถ่ายน้ำมันเครื่องก่อนส่งมอบทุกคัน',
  ],
  imageUrl: '/promo-glass.png',
};

const BODY_TYPES = [
  'รถเก๋ง 4 ประตู',
  'รถแฮทช์แบ็ก 5 ประตู',
  'รถกระบะ',
  'รถ SUV / PPV',
  'รถตู้ / MPV',
  'รถสปอร์ต / อื่นๆ',
];

const BUDGET_OPTIONS = [
  { value: 'all', label: 'งบประมาณ (ทั้งหมด)' },
  { value: 'under-300k', label: 'ไม่เกิน 300,000 บาท' },
  { value: '300k-500k', label: '300,000 - 500,000 บาท' },
  { value: '500k-800k', label: '500,000 - 800,000 บาท' },
  { value: 'over-800k', label: 'มากกว่า 800,000 บาท' },
];

const INSTALLMENT_OPTIONS = [
  { value: 'all', label: 'เรทผ่อนต่อเดือน (ทั้งหมด)' },
  { value: 'under-6000', label: 'ไม่เกิน 6,000 บาท/เดือน' },
  { value: '6000-8000', label: '6,000 - 8,000 บาท/เดือน' },
  { value: '8000-12000', label: '8,000 - 12,000 บาท/เดือน' },
  { value: 'over-12000', label: 'มากกว่า 12,000 บาท/เดือน' },
];

const TERM_MONTH_OPTIONS = [48, 60, 72, 84];
const COUPON_REWARDS = Array.of(500, 1000, 1500, 2000, 2500, 3000);
const COUPON_STORAGE_KEY = 'maturod_coupon_locked_3m_v1';
const COUPON_VALID_MONTHS = 3;

const VISIT_TIME_SLOTS = [
  '09:30 - 11:00 น.',
  '11:00 - 13:00 น.',
  '13:00 - 15:00 น.',
  '15:00 - 17:30 น.',
];

const STATUS_LABEL: Record<
  CarStatus,
  { text: string; badge: string; dot: string }
> = {
  available: {
    text: 'พร้อมขาย',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dot: 'bg-emerald-500',
  },
  reserved: {
    text: 'จองแล้ว',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    dot: 'bg-amber-500',
  },
  sold: {
    text: 'ขายแล้ว',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    dot: 'bg-rose-500',
  },
};

const GUARANTEE_ITEMS = [
  {
    title: 'รถคัดเกรด ตรวจสอบได้จริง',
    description:
      'การันตีไม่มีชนหนัก พลิกคว่ำ จมน้ำ ไฟไหม้ และตัดต่อตัวถัง',
  },
  {
    title: 'เลขไมล์แท้ ตรงประวัติดูแล',
    description: 'ตรวจสอบประวัติได้ มั่นใจได้ทุกคันก่อนออกรถ',
  },
  {
    title: 'มั่นใจทุกการตัดสินใจ',
    description: 'ยินดีรับซื้อคืนตามเงื่อนไขของทางร้าน',
  },
];

function getCarImages(car: Car): string[] {
  let list: string[] = [];

  if (Array.isArray(car.images)) {
    list = car.images.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0
    );
  } else if (typeof car.images === 'string' && car.images.trim()) {
    try {
      const parsed = JSON.parse(car.images);
      if (Array.isArray(parsed)) {
        list = parsed.filter(
          (item): item is string => typeof item === 'string' && item.trim().length > 0
        );
      } else {
        list = car.images
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    } catch {
      list = car.images
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  if (car.image_url && car.image_url.trim()) {
    if (!list.includes(car.image_url.trim())) {
      list = [car.image_url.trim(), ...list];
    }
  }

  return list;
}
async function uploadCompressedImageToStorage(
  file: File,
  folder = 'cars'
): Promise<string> {
  if (!supabase) throw new Error('ยังไม่ได้เชื่อมต่อ Supabase');
  const dataUrl = await compressImageFile(file, 1200, 0.8);
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const fileName = `${folder}/${Date.now()}-${crypto.randomUUID()}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('car-images')
    .upload(fileName, blob, { contentType: 'image/jpeg', upsert: false });

  if (uploadError) throw new Error(`อัปโหลดรูปไม่สำเร็จ: ${uploadError.message}`);

  const { data } = supabase.storage.from('car-images').getPublicUrl(fileName);
  return data.publicUrl;
}


function compressImageFile(
  file: File,
  maxDimension = 1000,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Invalid file data'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

function getDefaultVisitDate(): string {
  const now = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function calculateInstallment(
  carPrice: number,
  downPayment: number,
  annualInterestPercent: number,
  months: number
) {
  const safePrice = Math.max(0, Number.isFinite(carPrice) ? carPrice : 0);
  const safeDown = Math.min(
    safePrice,
    Math.max(0, Number.isFinite(downPayment) ? downPayment : 0)
  );
  const loanAmount = Math.max(0, safePrice - safeDown);
  const years = months / 12;
  const safeInterest = Math.max(
    0,
    Number.isFinite(annualInterestPercent) ? annualInterestPercent : 0
  );
  const totalInterest = loanAmount * (safeInterest / 100) * years;
  const totalBeforeVat = loanAmount + totalInterest;
  const monthlyBeforeVat = months > 0 ? totalBeforeVat / months : 0;
  const monthly = months > 0 ? Math.ceil(monthlyBeforeVat * 1.07) : 0;

  return {
    loanAmount,
    totalInterest: Math.round(totalInterest),
    monthlyBeforeVat: Math.round(monthlyBeforeVat),
    monthly,
  };
}

function buildInquiryText(
  car: Car,
  customPlan?: { downPayment: number; months: number; monthly: number }
) {
  const codeText = car.car_code ? `[รหัส ${car.car_code}] ` : '';
  const priceText = formatPriceBaht(car?.price);

  let financeText = '';
  const customMonthlyNum = Number(customPlan?.monthly);
  if (customPlan && Number.isFinite(customMonthlyNum) && customMonthlyNum > 0) {
    const downStr = formatNumberTH(customPlan.downPayment) ?? '0';
    const monthsStr = formatNumberTH(customPlan.months) ?? '0';
    const monthlyStr = formatNumberTH(customPlan.monthly) ?? '0';
    financeText = ` - คำนวณเบื้องต้น ดาวน์ ${downStr} บาท ผ่อน ${monthsStr} งวด ประมาณ ${monthlyStr} บาท/เดือน (รวม VAT 7%)`;
  } else {
    const instStr = formatNumberTH(car?.monthly_installment);
    if (instStr !== null) {
      financeText = ` - ผ่อนประมาณ ${instStr} บาท/เดือน`;
    }
  }

    return `สวัสดีครับ/ค่ะ สนใจรถ ${codeText}${car.brand} ${car.model} ปี ${car.year}${car.registration_year ? ` (จดทะเบียนปี ${car.registration_year})` : ''} (${priceText}${financeText}) จาก ${DEALER_INFO.shopName}`;

}

function buildBookingSummaryText(
  car: Car,
  booking: {
    customerName: string;
    customerPhone: string;
    visitDate: string;
    visitSlot: string;
    salesPerson: string;
    bookingNote: string;
  }
) {
  const codeText = car.car_code ? `[รหัส ${car.car_code}] ` : '';
  const priceText = formatPriceBaht(car?.price);

  return [
    `นัดหมายเข้ามาดูรถ - ${DEALER_INFO.shopName}`,
        `รถที่สนใจ: ${codeText}${car.brand} ${car.model} ปี ${car.year}${car.registration_year ? ` (จดทะเบียนปี ${car.registration_year})` : ''} (${priceText})`,

    `วันที่นัดหมาย: ${booking.visitDate || '-'} เวลา ${booking.visitSlot}`,
    `ผู้ติดต่อ: ${booking.customerName?.trim() || '-'} (${booking.customerPhone?.trim() || '-'})`,
    `เซลส์ที่ดูแล: ${booking.salesPerson}`,
    booking.bookingNote?.trim()
      ? `หมายเหตุ: ${booking.bookingNote.trim()}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function PhoneIcon({ className = 'w-4 h-4 shrink-0' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.21 2.2z" />
    </svg>
  );
}
type InternalDocItem = {
  name: string;
  url: string;
  type?: string;
  uploaded_at?: string;
};

export default function CarStockClient() {

  const [cars, setCars] = useState<Car[]>([]);
  const [editInternalDocs, setEditInternalDocs] = useState<InternalDocItem[]>([]);
const [isUploadingEditDoc, setIsUploadingEditDoc] = useState(false);

  const [promo, setPromo] = useState<PromoConfig>(DEFAULT_PROMO);
  const [promoImgBroken, setPromoImgBroken] = useState(false);
  const [promoSavedNotice, setPromoSavedNotice] = useState(false);
  const [dbError, setDbError] = useState('');
  const [dbSyncNotice, setDbSyncNotice] = useState('');
  const [isLoadingCars, setIsLoadingCars] = useState(true);
  const [isSavingDb, setIsSavingDb] = useState(false);
  const [localBackupCount, setLocalBackupCount] = useState(0);

  const [isAdmin, setIsAdmin] = useState(false);
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
    const [showPasscode, setShowPasscode] = useState(false);


  const [draftBodyType, setDraftBodyType] = useState<string>('all');
  const [draftBudget, setDraftBudget] = useState<string>('all');
  const [draftInstallment, setDraftInstallment] = useState<string>('all');
  const [draftBrand, setDraftBrand] = useState<string>('all');
  const [draftStatus, setDraftStatus] = useState<'all' | CarStatus>('all');
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [draftCodeOrPlate, setDraftCodeOrPlate] = useState('');

  const [appliedBodyType, setAppliedBodyType] = useState<string>('all');
  const [appliedBudget, setAppliedBudget] = useState<string>('all');
  const [appliedInstallment, setAppliedInstallment] = useState<string>('all');
  const [appliedBrand, setAppliedBrand] = useState<string>('all');
  const [appliedStatus, setAppliedStatus] = useState<'all' | CarStatus>('all');
  const [appliedCodeOrPlate, setAppliedCodeOrPlate] = useState('');

  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [modalImageIndex, setModalImageIndex] = useState(0);
  const [cardImageIndexes, setCardImageIndexes] = useState<
    Record<string, number>
  >({});
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedBooking, setCopiedBooking] = useState(false);
  const [logoBroken, setLogoBroken] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [visitDate, setVisitDate] = useState<string>('');
  const [visitSlot, setVisitSlot] = useState<string>(VISIT_TIME_SLOTS[0]);
  const [salesPerson, setSalesPerson] = useState<string>('แบงค์ (082-853-3440)');
  const [bookingNote, setBookingNote] = useState('');
  const [bookingSubmittedText, setBookingSubmittedText] = useState<string | null>(
    null
  );

  const [modalDownPayment, setModalDownPayment] = useState<string>('0');
  const [modalMonths, setModalMonths] = useState<number>(0);
  const [modalInterest, setModalInterest] = useState<string>('0');

  const [calcPrice, setCalcPrice] = useState<string>('0');
  const [calcDown, setCalcDown] = useState<string>('0');
  const [calcMonths, setCalcMonths] = useState<number>(0);
  const [calcInterest, setCalcInterest] = useState<string>('');
  const [couponResult, setCouponResult] = useState<{
    amount: number;
    code: string;
    claimedAtText: string;
    expiresAtText: string;
    expiresAtMs: number;
  } | null>(null);
  const [isSpinningCoupon, setIsSpinningCoupon] = useState(false);
  const [spinningDisplayAmount, setSpinningDisplayAmount] = useState(1000);
  const [copiedCoupon, setCopiedCoupon] = useState(false);

  const isCouponExpired = couponResult
    ? Date.now() > couponResult.expiresAtMs
    : false;

  useEffect(() => {
    try {
      const savedCoupon = window.localStorage.getItem(COUPON_STORAGE_KEY);
      if (savedCoupon) {
        const parsed = JSON.parse(savedCoupon);
        if (
          parsed &&
          typeof parsed.amount === 'number' &&
          parsed.code &&
          typeof parsed.expiresAtMs === 'number'
        ) {
          setCouponResult(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function handleSpinCoupon() {
    if (isSpinningCoupon || couponResult) return;

    try {
      if (window.localStorage.getItem(COUPON_STORAGE_KEY)) return;
    } catch {
      // ignore
    }

    setIsSpinningCoupon(true);

    let ticks = 0;
    const interval = setInterval(() => {
      const randomPreview =
        COUPON_REWARDS.at(Math.floor(Math.random() * COUPON_REWARDS.length)) ??
        500;
      setSpinningDisplayAmount(randomPreview);
      ticks++;

      if (ticks >= 18) {
        clearInterval(interval);
        const finalAmount =
          COUPON_REWARDS.at(
            Math.floor(Math.random() * COUPON_REWARDS.length)
          ) ?? 500;
        const randomDigits = Math.floor(1000 + Math.random() * 9000);

        const now = new Date();
        const expireDate = new Date(now);
        expireDate.setMonth(expireDate.getMonth() + COUPON_VALID_MONTHS);

        const dateFormat: Intl.DateTimeFormatOptions = {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        };

        const result = {
          amount: finalAmount,
          code: `MT-${finalAmount}-${randomDigits}`,
          claimedAtText: now.toLocaleDateString('th-TH', dateFormat),
          expiresAtText: expireDate.toLocaleDateString('th-TH', dateFormat),
          expiresAtMs: expireDate.getTime(),
        };

        setCouponResult(result);
        setIsSpinningCoupon(false);
        try {
          window.localStorage.setItem(
            COUPON_STORAGE_KEY,
            JSON.stringify(result)
          );
        } catch {
          // ignore
        }
      }
    }, 85);
  }

  async function handleCopyCoupon() {
    if (!couponResult || isCouponExpired) return;
    const text = `สวัสดีครับ/ค่ะ ขอใช้สิทธิ์คูปองส่วนลดออกรถ ${couponResult.amount.toLocaleString('th-TH')} บาท (รหัสคูปอง: ${couponResult.code} | ใช้ได้ถึงวันที่ ${couponResult.expiresAtText}) จากหน้าเว็บ ${DEALER_INFO.shopName} ครับ`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCoupon(true);
      setTimeout(() => setCopiedCoupon(false), 2000);
    } catch {
      window.prompt('คัดลอกข้อความรับสิทธิ์ส่วนลด:', text);
    }
  }

  function handleSendCouponToLine() {
    if (!couponResult || isCouponExpired) return;
    const text = `สวัสดีครับ/ค่ะ ขอใช้สิทธิ์คูปองส่วนลดออกรถ ${couponResult.amount.toLocaleString('th-TH')} บาท (รหัสคูปอง: ${couponResult.code} | ใช้ได้ถึงวันที่ ${couponResult.expiresAtText}) จากหน้าเว็บ ${DEALER_INFO.shopName}`;
    const lineUrl =
      'https://line.me' + '/R/oaMessage/%40vti8706t/?' + encodeURIComponent(text);
    window.open(lineUrl, '_blank', 'noopener,noreferrer');
  }

  const [carCodeInput, setCarCodeInput] = useState('');
  const [bodyTypeInput, setBodyTypeInput] = useState(BODY_TYPES[0]);
  const [brandInput, setBrandInput] = useState('');
  const [modelInput, setModelInput] = useState('');
  const [yearInput, setYearInput] = useState('');
    const [regYearInput, setRegYearInput] = useState('');

  const [colorInput, setColorInput] = useState('');
  const [mileageInput, setMileageInput] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [installmentInput, setInstallmentInput] = useState('');
  const [transmissionInput, setTransmissionInput] = useState('เกียร์ออโต้');
  const [fuelInput, setFuelInput] = useState('');
  const [plateInput, setPlateInput] = useState('');
    const [costPriceInput, setCostPriceInput] = useState('');
  const [repairBudgetInput, setRepairBudgetInput] = useState('');
  const [intakeDateInput, setIntakeDateInput] = useState(() => new Date().toISOString().split('T')[0]);
  const [internalDocsInput, setInternalDocsInput] = useState<{ name: string; url: string; type: string; uploaded_at: string }[]>([]);
  const [uploadingInternalDoc, setUploadingInternalDoc] = useState(false);
  const internalDocInputRef = React.useRef<HTMLInputElement | null>(null);

  const [statusInput, setStatusInput] = useState<CarStatus>('available');
    const [noteInput, setNoteInput] = useState('');

  const [imageListInput, setImageListInput] = useState<string[]>([]);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState('');

  const [editingCarId, setEditingCarId] = useState<string | null>(null);
  const [editCarCode, setEditCarCode] = useState('');
  const [editBodyType, setEditBodyType] = useState(BODY_TYPES[0]);
  const [editBrand, setEditBrand] = useState('');
  const [editModel, setEditModel] = useState('');
  const [editYear, setEditYear] = useState('2023');
    const [editRegYear, setEditRegYear] = useState('');

  const [editColor, setEditColor] = useState('');
  const [editMileage, setEditMileage] = useState('');
  const [editPrice, setEditPrice] = useState('');
    const [editDiscountPrice, setEditDiscountPrice] = useState('');

  const [editInstallment, setEditInstallment] = useState('');
  const [editTransmission, setEditTransmission] = useState('เกียร์ออโต้');
  const [editFuel, setEditFuel] = useState('เบนซิน');
  const [editPlate, setEditPlate] = useState('');
  const [editStatus, setEditStatus] = useState<CarStatus>('available');
  const [editNote, setEditNote] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editImageLoading, setEditImageLoading] = useState(false);
  const [editImageError, setEditImageError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);
  const promoFileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsSectionRef = useRef<HTMLElement | null>(null);
  const calculatorSectionRef = useRef<HTMLElement | null>(null);
  const guaranteeSectionRef = useRef<HTMLElement | null>(null);
  const locationSectionRef = useRef<HTMLElement | null>(null);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [bookingFilterStatus, setBookingFilterStatus] = useState<
    'all' | BookingStatus
  >('all');

  async function fetchAllFromSupabase() {
    if (!supabase) {
      setDbError(
        'ยังไม่ได้ตั้งค่า NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_ANON_KEY ในระบบ'
      );
      setIsLoadingCars(false);
      return;
    }

    setIsLoadingCars(true);
    setDbError('');

    try {
      const { data: carsData, error: carsErr } = await supabase
        .from('cars')
        .select('*')
        .order('created_at', { ascending: false });

      if (carsErr) {
        setDbError(`โหลดข้อมูลรถจาก Supabase ไม่สำเร็จ: ${carsErr.message}`);
      } else if (Array.isArray(carsData)) {
        setCars(carsData as Car[]);
      }

      const { data: promoData } = await supabase
        .from('promo_config')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (promoData) {
        setPromo({
          sideLabel: promoData.side_label || DEFAULT_PROMO.sideLabel,
          headline: promoData.headline || DEFAULT_PROMO.headline,
          title: promoData.title || DEFAULT_PROMO.title,
          description: promoData.description || DEFAULT_PROMO.description,
          perks: Array.isArray(promoData.perks)
            ? promoData.perks
            : DEFAULT_PROMO.perks,
          imageUrl:
            promoData.image_url !== null && promoData.image_url !== undefined
              ? promoData.image_url
              : DEFAULT_PROMO.imageUrl,
        });
      }
            const { data: bookingsData } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });

      if (Array.isArray(bookingsData)) {
        setBookings(bookingsData as BookingItem[]);
      }

    } catch {
      setDbError('เกิดข้อผิดพลาดขณะเชื่อมต่อฐานข้อมูล Supabase');
    } finally {
      setIsLoadingCars(false);
    }
  }

  useEffect(() => {
    setVisitDate(getDefaultVisitDate());
    try {
      const savedAuth = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (savedAuth === '1') {
        setIsAdmin(true);
      }

      const oldLocalCars = window.localStorage.getItem(LOCAL_CARS_STORAGE_KEY);
      if (oldLocalCars) {
        const parsed = JSON.parse(oldLocalCars);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLocalBackupCount(parsed.length);
        }
      }
    } catch {
      // ignore storage errors
    }

    fetchAllFromSupabase();
  }, []);

  async function handleMigrateLocalCarsToSupabase() {
    if (!supabase) return;
    try {
      const oldLocalCars = window.localStorage.getItem(LOCAL_CARS_STORAGE_KEY);
      if (!oldLocalCars) return;
      const parsed = JSON.parse(oldLocalCars);
      if (!Array.isArray(parsed) || parsed.length === 0) return;

      setIsSavingDb(true);
      setDbError('');

            const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      const rows = parsed.map((c: Car) => ({
        id: c.id && uuidRegex.test(c.id) ? c.id : crypto.randomUUID(),

        car_code: c.car_code || null,
        body_type: c.body_type || BODY_TYPES[0],
        brand: c.brand || 'ไม่ระบุยี่ห้อ',
        model: c.model || 'ไม่ระบุรุ่น',
        year: Number(c.year) || 2023,
        color: c.color || 'ไม่ระบุสี',
        mileage: Number(c.mileage) || 0,
        price: Number(c.price) || 0,
        monthly_installment: c.monthly_installment || null,
        transmission: c.transmission || 'เกียร์ออโต้',
        fuel: c.fuel || 'เบนซิน',
        plate: c.plate || 'รอจดทะเบียน',
        status: c.status || 'available',
        note: c.note || null,
        image_url: getCarImages(c)[0] || null,
        images: getCarImages(c),
        created_at: c.created_at || new Date().toISOString(),
      }));

      const { error } = await supabase.from('cars').upsert(rows);
      if (error) {
        setDbError(`ซิงก์ข้อมูลขึ้น Supabase ไม่สำเร็จ: ${error.message}`);
      } else {
        setDbSyncNotice(
          `อัปโหลดรถจากเครื่องนี้ขึ้น Supabase สำเร็จ ${rows.length} คัน! เปิดเครื่องอื่นดูได้ทันที`
        );
        await fetchAllFromSupabase();
      }
    } catch {
      setDbError('ไม่สามารถอ่านข้อมูลเก่าในเครื่องได้');
    } finally {
      setIsSavingDb(false);
    }
  }
  const [copiedShareId, setCopiedShareId] = useState<string | null>(null);

    const handledSharedCarRef = useRef<string | null>(null);
  const countedCarIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (cars.length === 0) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedCarParam = params.get('car');
      if (!sharedCarParam) return;
      if (handledSharedCarRef.current === sharedCarParam) return;

      const matched = cars.find(
        (c) =>
          (c.car_code &&
            c.car_code.toLowerCase() === sharedCarParam.toLowerCase()) ||
          c.id === sharedCarParam
      );

      if (matched) {
        handledSharedCarRef.current = sharedCarParam;
        openCarDetail(matched, 0);
      }
    } catch {
      // ignore URL errors
    }
  }, [cars]);

  function closeCarDetail() {
    setSelectedCar(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('car')) {
        url.searchParams.delete('car');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
  }

  function getCarShareUrl(car: Car): string {
    const key = car.car_code?.trim() || car.id;
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('car', key);
    return url.toString();
  }

  async function handleShareCarLink(car: Car) {
    const shareUrl = getCarShareUrl(car);
      const regText = car.registration_year ? ` (จดทะเบียนปี ${car.registration_year})` : '';

      const shareTitle = `${car.brand} ${car.model} ปี ${car.year}${regText} - ${DEALER_INFO.shopName}`;
   const shortText = `${car.car_code ? `[${car.car_code}] ` : ''}${car.brand} ${car.model} ปี ${car.year} (${Number(car.price).toLocaleString()} บ.)`;

  if (navigator.share) {
    try {
      await navigator.share({
        title: shareTitle,
        text: shortText,
        url: shareUrl,
      });
      return;
    } catch {
      // หากผู้ใช้กดยกเลิกหรือเบราว์เซอร์ไม่รองรับ ให้คัดลอกลิงก์แทน
    }
  }

  try {
    await navigator.clipboard.writeText(`${shortText}\n${shareUrl}`);
    setCopiedShareId(car.id);
    setTimeout(() => setCopiedShareId(null), 2500);
  } catch {

      window.prompt('คัดลอกลิงก์รถคันนี้เพื่อส่งต่อ:', shareUrl);
    }
  }

  function openCarDetail(car: Car, startIndex = 0) {
    setSelectedCar(car);
    setModalImageIndex(startIndex);
    setModalDownPayment('0');
    setModalMonths(0);
    setModalInterest('0');
    setVisitDate(getDefaultVisitDate());
    setVisitSlot(VISIT_TIME_SLOTS[0]);
    setBookingSubmittedText(null);
    setCopiedBooking(false);
        if (
      supabase &&
      car.id &&
      !isAdmin &&
      !countedCarIdsRef.current.has(car.id)
    ) {
      countedCarIdsRef.current.add(car.id);
      supabase.rpc('increment_car_view', { target_car_id: car.id }).then();
    }

  }

  const visibleBaseCars = useMemo(() => {
    if (isAdmin) return cars;
    return cars.filter((car) => car.status !== 'sold');
  }, [cars, isAdmin]);

  const brands = useMemo(() => {
    const unique = Array.from(
      new Set(visibleBaseCars.map((c) => c.brand).filter(Boolean))
    );
    return unique.sort((a, b) => a.localeCompare(b));
  }, [visibleBaseCars]);

  const summary = useMemo(() => {
    return {
      total: cars.length,
      available: cars.filter((c) => c.status === 'available').length,
      reserved: cars.filter((c) => c.status === 'reserved').length,
      sold: cars.filter((c) => c.status === 'sold').length,
    };
  }, [cars]);

  const modalFinanceResult = useMemo(() => {
    if (!selectedCar)
      return {
        loanAmount: 0,
        totalInterest: 0,
        monthlyBeforeVat: 0,
        monthly: 0,
      };
    return calculateInstallment(
      Number(selectedCar.price) || 0,
      Number(modalDownPayment) || 0,
      Number(modalInterest) || 0,
      modalMonths
    );
  }, [selectedCar, modalDownPayment, modalInterest, modalMonths]);

  const standaloneFinanceResult = useMemo(() => {
    return calculateInstallment(
      Number(calcPrice) || 0,
      Number(calcDown) || 0,
      Number(calcInterest) || 0,
      calcMonths
    );
  }, [calcPrice, calcDown, calcInterest, calcMonths]);

  const filteredCars = useMemo(() => {
    const q = appliedCodeOrPlate.trim().toLowerCase();
    return visibleBaseCars.filter((car) => {
      const matchBody =
        appliedBodyType === 'all' ? true : car.body_type === appliedBodyType;
      const matchStatus =
        appliedStatus === 'all' ? true : car.status === appliedStatus;
      const matchBrand =
        appliedBrand === 'all' ? true : car.brand === appliedBrand;

      const priceNum = Number(car.price) || 0;
      let matchBudget = true;
      if (appliedBudget === 'under-300k') matchBudget = priceNum <= 300000;
      else if (appliedBudget === '300k-500k')
        matchBudget = priceNum > 300000 && priceNum <= 500000;
      else if (appliedBudget === '500k-800k')
        matchBudget = priceNum > 500000 && priceNum <= 800000;
      else if (appliedBudget === 'over-800k') matchBudget = priceNum > 800000;

      let matchInstallment = true;
      const inst = Number(car.monthly_installment) || 0;
      if (appliedInstallment !== 'all') {
        if (!inst) matchInstallment = false;
        else if (appliedInstallment === 'under-6000')
          matchInstallment = inst <= 6000;
        else if (appliedInstallment === '6000-8000')
          matchInstallment = inst > 6000 && inst <= 8000;
        else if (appliedInstallment === '8000-12000')
          matchInstallment = inst > 8000 && inst <= 12000;
        else if (appliedInstallment === 'over-12000')
          matchInstallment = inst > 12000;
      }

      const matchQuery =
        !q ||
            `${car.car_code || ''} ${car.plate} ${car.brand} ${car.model} ${car.year} ${car.registration_year || ''} ${car.color}`

          .toLowerCase()
          .includes(q);

      return (
        matchBody &&
        matchStatus &&
        matchBrand &&
        matchBudget &&
        matchInstallment &&
        matchQuery
      );
    });
  }, [
    visibleBaseCars,
    appliedBodyType,
    appliedBudget,
    appliedInstallment,
    appliedBrand,
    appliedStatus,
    appliedCodeOrPlate,
  ]);

  function handleApplyTypeAndBudgetSearch(e: React.FormEvent) {
    e.preventDefault();
    setAppliedBodyType(draftBodyType);
    setAppliedBudget(draftBudget);
    setAppliedInstallment(draftInstallment);
    setAppliedBrand(draftBrand);
    setAppliedStatus(draftStatus);
    resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  function handleApplyCodeOrPlateSearch(e: React.FormEvent) {
    e.preventDefault();
    setAppliedCodeOrPlate(draftCodeOrPlate);
    resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  function handleResetAllFilters() {
    setDraftBodyType('all');
    setDraftBudget('all');
    setDraftInstallment('all');
    setDraftBrand('all');
    setDraftStatus('all');
    setDraftCodeOrPlate('');

    setAppliedBodyType('all');
    setAppliedBudget('all');
    setAppliedInstallment('all');
    setAppliedBrand('all');
    setAppliedStatus('all');
    setAppliedCodeOrPlate('');
  }

  function handleToggleAdminButton() {
    if (isAdmin) {
      setIsAdmin(false);
      setEditingCarId(null);
      if (appliedStatus === 'sold') {
        setAppliedStatus('all');
        setDraftStatus('all');
      }
      try {
        window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
      } catch {
        // ignore
      }
      return;
    }
    setPasscodeInput('');
    setPasscodeError('');
    setShowPasscodeModal(true);
  }

   async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = passcodeInput.trim();
    if (!code) return;

    const { data } = unlockSupabase
      ? await unlockSupabase
          .from('office_users')
          .select('id')
          .eq('passcode', code)
          .maybeSingle()
      : { data: null };

    if (data || code === ADMIN_PASSCODE) {
      setIsAdmin(true);
      setShowPasscodeModal(false);
      setPasscodeError('');
      try {
        window.sessionStorage.setItem(AUTH_STORAGE_KEY, '1');
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPasscodeError('รหัสผ่านจัดการสต๊อกไม่ถูกต้อง');
    }
  }



  async function handleCopyInquiry(
    car: Car,
    customPlan?: { downPayment: number; months: number; monthly: number }
  ) {
    const text = buildInquiryText(car, customPlan);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(car.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt('คัดลอกข้อความทักแชตด้านล่าง:', text);
    }
  }
    async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCar) return;
    if (!customerName.trim() || !customerPhone.trim() || !visitDate) return;

    const summaryText = buildBookingSummaryText(selectedCar, {
      customerName,
      customerPhone,
      visitDate,
      visitSlot,
      salesPerson,
      bookingNote,
    });
    setBookingSubmittedText(summaryText);

    if (supabase) {
      const carTitle = `${selectedCar.brand} ${selectedCar.model} ปี ${selectedCar.year}`;
      const { data: insertedBooking } = await supabase
        .from('bookings')
        .insert({
          car_id: selectedCar.id,
          car_code: selectedCar.car_code || null,
          car_title: carTitle,
          car_price: Number(selectedCar.price) || null,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          visit_date: visitDate,
          visit_slot: visitSlot,
          sales_person: salesPerson,
          booking_note: bookingNote.trim() || null,
          status: 'pending',
        })
        .select()
        .single();

      if (insertedBooking) {
        setBookings((prev) => [insertedBooking as BookingItem, ...prev]);
      }
    }

    const encodedText = encodeURIComponent(summaryText);
    const lineOaMessageUrl =
      'https://line.me' + '/R/oaMessage/%40vti8706t/?' + encodedText;

    window.open(lineOaMessageUrl, '_blank', 'noopener,noreferrer');
  }

  async function handleUpdateBookingStatus(
    bookingId: string,
    newStatus: BookingStatus
  ) {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
    );
    if (supabase) {
      await supabase
        .from('bookings')
        .update({ status: newStatus })
        .eq('id', bookingId);
    }
  }

  async function handleDeleteBooking(bookingId: string) {
    if (!window.confirm('ยืนยันลบรายการนัดหมายนี้ใช่หรือไม่?')) return;
    setBookings((prev) => prev.filter((b) => b.id !== bookingId));
    if (supabase) {
      await supabase.from('bookings').delete().eq('id', bookingId);
    }
  }



  async function handleCopyBookingText() {
    if (!bookingSubmittedText) return;
    try {
      await navigator.clipboard.writeText(bookingSubmittedText);
      setCopiedBooking(true);
      setTimeout(() => setCopiedBooking(false), 2000);
    } catch {
      window.prompt('คัดลอกรายละเอียดนัดหมายด้านล่าง:', bookingSubmittedText);
    }
  }

  async function processMultipleImageFiles(
    files: File[],
    onSuccess: (urls: string[]) => void,
    onErrorMsg: (msg: string) => void,
    setLoading: (val: boolean) => void
  ) {
    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      onErrorMsg('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WEBP)');
      return;
    }

    setLoading(true);
    onErrorMsg('');

      try {
      const uploadedUrls: string[] = [];
      for (const file of imageFiles) {
        const publicUrl = await uploadCompressedImageToStorage(file, 'cars');
        uploadedUrls.push(publicUrl);
      }
      onSuccess(uploadedUrls);
    } catch (err) {
      onErrorMsg(
        err instanceof Error ? err.message : 'อัปโหลดรูปภาพขึ้น Storage ไม่สำเร็จ'
      );
    } finally {
      setLoading(false);
    }
  }


  function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    processMultipleImageFiles(
      files,
      (loaded) => setImageListInput((prev) => [...prev, ...loaded]),
      setImageError,
      setImageLoading
    );

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleRemoveImageAt(index: number) {
    setImageListInput((prev) => prev.filter((_, idx) => idx !== index));
  }
    const [draggedImageIdx, setDraggedImageIdx] = useState<number | null>(null);
  const [draggedEditImageIdx, setDraggedEditImageIdx] = useState<number | null>(null);

  function moveItemInArray<T>(list: T[], fromIndex: number, toIndex: number): T[] {
    if (toIndex < 0 || toIndex >= list.length) return list;
    const copy = [...list];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    return copy;
  }

  function handleMoveImage(index: number, delta: number) {
    setImageListInput((prev) => moveItemInArray(prev, index, index + delta));
  }

  function handleSetMainImage(index: number) {
    setImageListInput((prev) => moveItemInArray(prev, index, 0));
  }

  function handleMoveEditImage(index: number, delta: number) {
    setEditImages((prev) => moveItemInArray(prev, index, index + delta));
  }

  function handleSetMainEditImage(index: number) {
    setEditImages((prev) => moveItemInArray(prev, index, 0));
  }

  function handleClearSelectedImages() {
    setImageListInput([]);
    setImageError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleStartEditCar(car: Car) {
    setEditingCarId(car.id);
    setEditCarCode(car.car_code || '');
    setEditBodyType(car.body_type || BODY_TYPES[0]);
    setEditBrand(car.brand || '');
    setEditModel(car.model || '');
    setEditYear(String(car.year || 2023));
        setEditRegYear(car.registration_year ? String(car.registration_year) : '');

    setEditColor(car.color || '');
        setEditDiscountPrice(car.discount_price ? String(car.discount_price) : '');

    setEditMileage(String(car.mileage ?? 0));
    setEditPrice(String(car.price ?? 0));
    setEditInstallment(
      car.monthly_installment ? String(car.monthly_installment) : ''
    );
    setEditTransmission(car.transmission || 'เกียร์ออโต้');
    setEditFuel(car.fuel || 'เบนซิน');
    setEditPlate(car.plate || '');
    setEditStatus(car.status || 'available');
    setEditNote(car.note || '');
    setEditImages(getCarImages(car));
    setEditImageError('');
    setEditInternalDocs(Array.isArray(car.internal_docs) ? car.internal_docs : []);

  }

  function handleEditImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    processMultipleImageFiles(
      files,
      (loaded) => setEditImages((prev) => [...prev, ...loaded]),
      setEditImageError,
      setEditImageLoading
    );

    if (editFileInputRef.current) {
      editFileInputRef.current.value = '';
    }
  }

  function handleRemoveEditImageAt(index: number) {
    setEditImages((prev) => prev.filter((_, idx) => idx !== index));
  }
async function handleUploadEditDocs(e: React.ChangeEvent<HTMLInputElement>) {
  const files = e.target.files;
  if (!files || files.length === 0 || !supabase) return;

  setIsUploadingEditDoc(true);
  const uploadedList: InternalDocItem[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const fileExt = file.name.split('.').pop();
    const safeFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const filePath = `internal/${safeFileName}`;

    const { error: uploadError } = await supabase.storage
      .from('car-docs')
      .upload(filePath, file);

    if (uploadError) {
      alert(`อัปโหลดไฟล์ "${file.name}" ไม่สำเร็จ: ${uploadError.message}`);
      continue;
    }

    const { data: publicUrlData } = supabase.storage
      .from('car-docs')
      .getPublicUrl(filePath);

    uploadedList.push({
      name: file.name,
      url: publicUrlData.publicUrl,
      type: file.type,
      uploaded_at: new Date().toISOString(),
    });
  }

  if (uploadedList.length > 0) {
    setEditInternalDocs((prev) => [...prev, ...uploadedList]);
  }

  setIsUploadingEditDoc(false);
  e.target.value = '';
}

function handleRemoveEditDoc(index: number) {
  setEditInternalDocs((prev) => prev.filter((_, idx) => idx !== index));
}

  async function handleSaveEditedCar(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !editingCarId || !supabase) return;
    if (!editBrand.trim() || !editModel.trim()) return;

    setIsSavingDb(true);
    setDbError('');

    const updatedCar: Car = {
      id: editingCarId,
      car_code: editCarCode.trim() || undefined,
      body_type: editBodyType,
      brand: editBrand.trim(),
      model: editModel.trim(),
      year: Number(editYear) || 2023,
      registration_year: editRegYear.trim() ? Number(editRegYear) : null,
      color: editColor.trim() || 'ไม่ระบุสี',
      mileage: Number(editMileage) || 0,
      price: Number(editPrice) || 0,
         discount_price: editDiscountPrice ? Number(editDiscountPrice) : null,

      monthly_installment: editInstallment ? Number(editInstallment) : null,
      transmission: editTransmission.trim() || 'เกียร์ออโต้',
      fuel: editFuel.trim() || 'เบนซิน',
      plate: editPlate.trim() || 'รอจดทะเบียน',
      status: editStatus,
      note: editNote.trim() || null,
      image_url: editImages[0] || null,
      images: editImages,
          internal_docs: editInternalDocs,

    };

    const { error } = await supabase
      .from('cars')
      .update({
        car_code: updatedCar.car_code || null,
        body_type: updatedCar.body_type,
        brand: updatedCar.brand,
        model: updatedCar.model,
        year: updatedCar.year,
                registration_year: updatedCar.registration_year ?? null,

        color: updatedCar.color,
        mileage: updatedCar.mileage,
        price: updatedCar.price,
                discount_price: updatedCar.discount_price ?? null,

        monthly_installment: updatedCar.monthly_installment,
        transmission: updatedCar.transmission,
        fuel: updatedCar.fuel,
        plate: updatedCar.plate,
        status: updatedCar.status,
        note: updatedCar.note,
        image_url: updatedCar.image_url,
        images: updatedCar.images,
        internal_docs: updatedCar.internal_docs,

      })
      .eq('id', editingCarId);

    setIsSavingDb(false);

    if (error) {
      setDbError(`บันทึกการแก้ไขขึ้น Supabase ไม่สำเร็จ: ${error.message}`);
      return;
    }

    setCars((prev) =>
      prev.map((item) =>
        item.id === editingCarId ? { ...item, ...updatedCar } : item
      )
    );
    if (selectedCar?.id === editingCarId) {
      setSelectedCar((prev) => (prev ? { ...prev, ...updatedCar } : null));
    }
    setDbSyncNotice('บันทึกการแก้ไขขึ้น Supabase เรียบร้อยแล้ว ทุกเครื่องเห็นตรงกัน!');
    setEditingCarId(null);
    setEditImageError('');
  }

  async function handleSavePromoToSupabase() {
    if (!supabase) return;
    setIsSavingDb(true);
    setDbError('');

    const { error } = await supabase.from('promo_config').upsert({
      id: 1,
      side_label: promo.sideLabel,
      headline: promo.headline,
      title: promo.title,
      description: promo.description,
      perks: promo.perks,
      image_url: promo.imageUrl,
    });

    setIsSavingDb(false);

    if (error) {
      setDbError(`บันทึกโปรโมชันขึ้น Supabase ไม่สำเร็จ: ${error.message}`);
      return;
    }

    setPromoSavedNotice(true);
    setTimeout(() => setPromoSavedNotice(false), 3000);
  }

  async function handlePromoImageFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
        const publicUrl = await uploadCompressedImageToStorage(file, 'promo');
    const nextPromo = { ...promo, imageUrl: publicUrl };

    setPromo(nextPromo);
    setPromoImgBroken(false);

    if (supabase) {
      await supabase.from('promo_config').upsert({
        id: 1,
        side_label: nextPromo.sideLabel,
        headline: nextPromo.headline,
        title: nextPromo.title,
        description: nextPromo.description,
        perks: nextPromo.perks,
        image_url: nextPromo.imageUrl,
      });
      setPromoSavedNotice(true);
      setTimeout(() => setPromoSavedNotice(false), 3000);
    }
  }

    async function handleInternalDocUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0 || !supabase) return;
    setUploadingInternalDoc(true);
    try {
      const uploaded: { name: string; url: string; type: string; uploaded_at: string }[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split('.').pop() || 'file';
        const safePath = `internal-docs/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('car-images')
          .upload(safePath, file, { upsert: true });
        if (!upErr) {
          const { data: pubData } = supabase.storage.from('car-images').getPublicUrl(safePath);
          if (pubData?.publicUrl) {
            uploaded.push({
              name: file.name,
              url: pubData.publicUrl,
              type: file.type || ext,
              uploaded_at: new Date().toISOString(),
            });
          }
        }
      }
      if (uploaded.length > 0) {
        setInternalDocsInput((prev) => [...prev, ...uploaded]);
      }
    } finally {
      setUploadingInternalDoc(false);
      if (internalDocInputRef.current) internalDocInputRef.current.value = '';
    }
  }

  async function handleAddCar(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !supabase) return;
    if (!brandInput.trim() || !modelInput.trim()) return;

    setIsSavingDb(true);
    setDbError('');

    const autoCode =
      carCodeInput.trim() ||
      `MT-${String(cars.length + 1).padStart(3, '0')}`;

    const newCar: Car = {
      id: crypto.randomUUID(),
      car_code: autoCode,
      body_type: bodyTypeInput,
      brand: brandInput.trim(),
      model: modelInput.trim(),
      year: Number(yearInput) || 2023,
      registration_year: regYearInput.trim() ? Number(regYearInput.trim()) : null,
      color: colorInput.trim() || 'ไม่ระบุสี',
      mileage: Number(mileageInput) || 0,
      price: Number(priceInput) || 0,
      monthly_installment: installmentInput ? Number(installmentInput) : null,
      transmission: transmissionInput.trim() || 'เกียร์ออโต้',
      fuel: fuelInput.trim() || 'เบนซิน',
      plate: plateInput.trim() || 'รอจดทะเบียน',
      status: statusInput,
      note: noteInput.trim() || null,
      image_url: imageListInput[0] || null,
      images: imageListInput,
      created_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('cars').insert({
      id: newCar.id,
      car_code: newCar.car_code || null,
      body_type: newCar.body_type,
      brand: newCar.brand,
      model: newCar.model,
      year: newCar.year,
      registration_year: newCar.registration_year ?? null,
      color: newCar.color,
      mileage: newCar.mileage,
      price: newCar.price,
      monthly_installment: newCar.monthly_installment,
      transmission: newCar.transmission,
      fuel: newCar.fuel,
      plate: newCar.plate,
      status: newCar.status,
      note: newCar.note,
      image_url: newCar.image_url,
      images: newCar.images,
      cost_price: costPriceInput ? Number(costPriceInput) : 0,
      repair_budget: repairBudgetInput ? Number(repairBudgetInput) : 0,
      intake_date: intakeDateInput || new Date().toISOString().split('T')[0],
      internal_docs: internalDocsInput,
      created_at: newCar.created_at,
    });

    setIsSavingDb(false);

    if (error) {
      setDbError(`เพิ่มรถลง Supabase ไม่สำเร็จ: ${error.message}`);
      return;
    }

    setCars((prev) => [newCar, ...prev]);
    setDbSyncNotice(
      `เพิ่มรถ ${newCar.brand} ${newCar.model} ขึ้น Supabase เรียบร้อยแล้ว!`
    );
    setCarCodeInput('');
    setBodyTypeInput(BODY_TYPES[0]);
    setBrandInput('');
    setModelInput('');
    setColorInput('');
    setMileageInput('');
    setPriceInput('');
    setInstallmentInput('');
    setPlateInput('');
    setCostPriceInput('');
    setRepairBudgetInput('');
    setIntakeDateInput(new Date().toISOString().split('T')[0]);
    setInternalDocsInput([]);
    setNoteInput('');
    setImageListInput([]);
    setImageError('');
    setStatusInput('available');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }


  async function handleStatusChange(id: string, nextStatus: CarStatus) {
    if (!isAdmin || !supabase) return;
    const { error } = await supabase
      .from('cars')
      .update({ status: nextStatus })
      .eq('id', id);

    if (error) {
      setDbError(`อัปเดตสถานะไม่สำเร็จ: ${error.message}`);
      return;
    }

    setCars((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      )
    );
    if (selectedCar?.id === id) {
      setSelectedCar((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
  }

  async function handleDeleteCar(id: string) {
    if (!isAdmin || !supabase) return;
    const { error } = await supabase.from('cars').delete().eq('id', id);

    if (error) {
      setDbError(`ลบรายการไม่สำเร็จ: ${error.message}`);
      return;
    }

    setCars((prev) => prev.filter((item) => item.id !== id));
    if (selectedCar?.id === id) {
      setSelectedCar(null);
    }
    if (editingCarId === id) {
      setEditingCarId(null);
    }
  }

  function handleCycleCardImage(carId: string, total: number, delta: number) {
    if (total <= 1) return;
    setCardImageIndexes((prev) => {
      const current = prev[carId] || 0;
      const next = (current + delta + total) % total;
      return { ...prev, [carId]: next };
    });
  }

  function handleSelectCardImage(carId: string, index: number) {
    setCardImageIndexes((prev) => ({ ...prev, [carId]: index }));
  }

  const hasActiveFilters =
    appliedBodyType !== 'all' ||
    appliedBudget !== 'all' ||
    appliedInstallment !== 'all' ||
    appliedBrand !== 'all' ||
    appliedStatus !== 'all' ||
    appliedCodeOrPlate.trim() !== '';

  const selectedCarImages = selectedCar ? getCarImages(selectedCar) : [];
  const activeModalImage =
    selectedCarImages[modalImageIndex] || selectedCarImages[0] || '';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-purple-50 via-white to-purple-50/40 text-slate-900">
      <div className="bg-purple-950 text-purple-100 border-b border-amber-400/30">
        <div className="w-full px-4 sm:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">

          <button
            type="button"
            onClick={() => setShowPromoModal(true)}
            className="font-semibold text-amber-300 hover:text-amber-200 text-left cursor-pointer"
          >
            {promo.headline} (คลิกดูรูปของแจก)
          </button>
          <p className="text-purple-200 font-medium hidden sm:block">
            {DEALER_INFO.openHours} - มีรถในสต๊อก {visibleBaseCars.length} คัน
          </p>
        </div>
      </div>

      <header className="bg-gradient-to-r from-purple-950 via-purple-900 to-purple-950 text-white border-b-2 border-amber-400 shadow-md ">
        <div className="w-full px-4 sm:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">

          <div className="flex items-center gap-3.5 min-w-0">
            {!logoBroken ? (
              <img
                src={DEALER_INFO.logoSrc}
                alt={`${DEALER_INFO.brandName} - ${DEALER_INFO.shopName}`}
                onError={() => setLogoBroken(true)}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-contain bg-purple-950 border-2 border-amber-400/70 p-1.5 shadow-md shrink-0"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-purple-900 text-amber-300 border-2 border-amber-400/70 flex items-center justify-center font-extrabold text-xl shrink-0">
                MC
              </div>
            )}

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                  {DEALER_INFO.brandName}
                </p>
                {isAdmin ? (
                  <span className="text-[11px] bg-emerald-400/20 text-emerald-200 border border-emerald-300/50 px-2.5 py-0.5 rounded-full font-bold">
                    โหมดจัดการสต๊อก (เชื่อม Supabase ออนไลน์)
                  </span>
                ) : (
                  <span className="text-[11px] bg-amber-400/15 text-amber-200 border border-amber-300/40 px-2.5 py-0.5 rounded-full font-bold">
                    รถคัดเกรดพร้อมขายอัปเดตสดใหม่
                  </span>
                )}
              </div>

              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                {DEALER_INFO.shopName}
              </h1>
              <p className="text-xs text-purple-200 font-medium truncate sm:whitespace-normal">
                {DEALER_INFO.location}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-amber-400 text-purple-950 text-xs sm:text-sm font-extrabold shadow-xs flex flex-col justify-center leading-tight">
              {DEALER_INFO.phones.map((phone) => (
                <a
                  key={phone.href}
                  href={phone.href}
                  className="inline-flex items-center gap-1.5 hover:underline py-0.5 whitespace-nowrap"
                >
                  <PhoneIcon className="w-3.5 h-3.5 text-purple-950" />
                  <span>
                    {phone.display} ({phone.name})
                  </span>
                </a>
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              <a
                href={DEALER_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold transition shadow-xs whitespace-nowrap text-center"
              >
                เพจ Facebook
              </a>
              <a
                href={DEALER_INFO.lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold transition shadow-xs whitespace-nowrap text-center"
              >
                ทัก LINE ร้าน
              </a>
            </div>
          </div>
        </div>

        <div className="bg-purple-900/90 border-t border-purple-800/80">
          <div className="w-full px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-purple-100 font-medium">
              <span>การันตีไม่มีชนหนัก-จมน้ำ</span>
              <span className="hidden md:inline">เลขไมล์แท้ ตรวจสอบได้</span>
              <span className="hidden lg:inline">ไฟแนนซ์อนุมัติไว ดันทุกเคส</span>
            </div>

            <nav className="flex items-center gap-3 font-bold text-amber-300">
              <button
                type="button"
                onClick={() =>
                  resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                }
                className="hover:text-amber-200 cursor-pointer"
              >
                รถในสต๊อก ({visibleBaseCars.length})
              </button>
              <span className="text-purple-500">|</span>
              <button
                type="button"
                onClick={() => setShowPromoModal(true)}
                className="hover:text-amber-200 cursor-pointer"
              >
                โปรแจกแก้วน้ำ
              </button>
              <span className="text-purple-500">|</span>
              <button
                type="button"
                onClick={() =>
                  calculatorSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                  })
                }
                className="hover:text-amber-200 cursor-pointer"
              >
                คำนวณค่างวด
              </button>
              <span className="hidden sm:inline text-purple-500">|</span>
              <button
                type="button"
                onClick={() =>
                  guaranteeSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                  })
                }
                className="hidden sm:inline hover:text-amber-200 cursor-pointer"
              >
                การันตีคุณภาพ
              </button>
              <span className="hidden sm:inline text-purple-500">|</span>
              <button
                type="button"
                onClick={() =>
                  locationSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                  })
                }
                className="hidden sm:inline hover:text-amber-200 cursor-pointer"
              >
                โลเคชั่นร้าน
              </button>
            </nav>
          </div>
        </div>
      </header>
            {!isAdmin && (
        <aside className="max-w-6xl w-full mx-auto px-4 pt-3">
          <div className="bg-gradient-to-r from-purple-950 via-purple-900 to-purple-950 text-white rounded-2xl px-4 py-2.5 shadow-sm border border-amber-400/80 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-center sm:text-left">
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400 text-purple-950 shrink-0">
                สุ่มฟรี 1 สิทธิ์ • อายุ 3 เดือน
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-white">
                คูปองส่วนลดออกรถ{' '}
                <strong className="text-amber-300">500 - 3,000 บาท</strong>
              </span>
            </div>

            {!couponResult ? (
              <div className="flex items-center gap-2 shrink-0">
                {isSpinningCoupon ? (
                  <span className="text-sm font-extrabold text-amber-300 px-3 py-1">
                    กำลังสุ่ม... {spinningDisplayAmount.toLocaleString('th-TH')} บาท
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSpinCoupon}
                    className="py-1.5 px-4 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-purple-950 text-xs font-extrabold shadow-xs transition cursor-pointer"
                  >
                    กดสุ่มรับคูปอง
                  </button>
                )}
              </div>
            ) : isCouponExpired ? (
              <div className="flex items-center gap-2 text-xs shrink-0">
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 border border-rose-400/40 font-bold">
                  คูปองหมดอายุแล้ว ({couponResult.code})
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
                <div className="bg-amber-300 text-purple-950 px-2.5 py-1 rounded-lg text-xs font-extrabold">
                  ได้ส่วนลด {couponResult.amount.toLocaleString('th-TH')} บ. • รหัส:{' '}
                  <span className="underline">{couponResult.code}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCoupon}
                  className="py-1 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold cursor-pointer transition"
                >
                  {copiedCoupon ? 'ก๊อปแล้ว!' : 'ก๊อปโค้ด'}
                </button>
                <button
                  type="button"
                  onClick={handleSendCouponToLine}
                  className="py-1 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-[11px] font-extrabold cursor-pointer transition"
                >
                  ส่งเข้า LINE
                </button>
              </div>
            )}
          </div>
        </aside>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-6">
        {dbError && (
          <div className="bg-rose-50 border border-rose-300 text-rose-800 px-4 py-3 rounded-2xl text-xs font-bold">
            {dbError}
          </div>
        )}

        {isAdmin && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-purple-950 text-white px-4 py-3 rounded-2xl border border-amber-400/50">
              <p className="text-xs sm:text-sm font-bold text-amber-300">
                โหมดจัดการสต๊อกออนไลน์ (บันทึกตรงเข้า Supabase ทุกเครื่องเห็นตรงกันทันที)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchAllFromSupabase}
                  className="px-3 py-1.5 rounded-xl bg-purple-800 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
                >
                  รีเฟรชข้อมูลล่าสุด
                </button>
                <button
                  type="button"
                  onClick={handleToggleAdminButton}
                  className="px-3 py-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-purple-950 text-xs font-extrabold cursor-pointer"
                >
                  ล็อกสิทธิ์แก้ไข
                </button>
              </div>
            </div>

            {dbSyncNotice && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-2xl text-xs font-bold">
                {dbSyncNotice}
              </div>
            )}
         

            <div className="bg-white rounded-2xl border border-purple-300 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-purple-950">
                    เพิ่มรถเข้าสต๊อกใหม่ (บันทึกขึ้น Supabase ทันที)
                  </h2>
                  <p className="text-xs text-slate-500">
                    ย่อขนาดรูปอัตโนมัติให้คมชัดและอัปโหลดได้ทีละหลายรูป (20+ รูป)
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-700">
                  ซิงก์ข้ามเครื่องอัตโนมัติ
                </span>
              </div>

              <form
                onSubmit={handleAddCar}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    รหัสรถ
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น MT-004 (เว้นว่างได้)"
                    value={carCodeInput}
                    onChange={(e) => setCarCodeInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ประเภทรถ
                  </label>
                  <select
                    value={bodyTypeInput}
                    onChange={(e) => setBodyTypeInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {BODY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ยี่ห้อรถ *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น Honda"
                    value={brandInput}
                    onChange={(e) => setBrandInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    รุ่นรถ *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น City Hatchback 1.0 Turbo"
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ปี ค.ศ.
                  </label>
                  <input
                    type="number"
                    placeholder="เช่น 2023"
                    value={yearInput}
                    onChange={(e) => setYearInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      ปีที่จดทะเบียน (ค.ศ.)
                    </label>
                    <input
                      type="number"
                      placeholder="เช่น 2024"
                      value={regYearInput}
                      onChange={(e) => setRegYearInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    สีรถ
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น ขาวมุก"
                    value={colorInput}
                    onChange={(e) => setColorInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    เลขไมล์ (กม.)
                  </label>
                  <input
                    type="number"
                    placeholder="เช่น 42000"
                    value={mileageInput}
                    onChange={(e) => setMileageInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ราคาขาย (บาท)
                  </label>
                  <input
                    type="number"
                    placeholder="เช่น 459000"
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ผ่อน/เดือนโดยประมาณ (บาท)
                  </label>
                  <input
                    type="number"
                    placeholder="เช่น 8400 (ถ้ามี)"
                    value={installmentInput}
                    onChange={(e) => setInstallmentInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    สถานะรถ
                  </label>
                  <select
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value as CarStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="available">พร้อมขาย</option>
                    <option value="reserved">จองแล้ว</option>
                    <option value="sold">ขายแล้ว (ซ่อนจากหน้าหลัก)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ระบบเกียร์
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น เกียร์ออโต้ CVT"
                    value={transmissionInput}
                    onChange={(e) => setTransmissionInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    เชื้อเพลิง
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น เบนซิน / ดีเซล"
                    value={fuelInput}
                    onChange={(e) => setFuelInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    เลขทะเบียน
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น กข 1234 กทม."
                    value={plateInput}
                    onChange={(e) => setPlateInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-4 rounded-2xl border border-amber-300 bg-amber-50/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-purple-950">
                      ข้อมูลต้นทุน & เอกสารภายใน (สำหรับสำนักงาน — ไม่แสดงบนหน้าเว็บลูกค้า)
                    </p>
                    <span className="text-[11px] font-bold text-amber-800">
                      * เว้นว่างได้ สามารถไปกรอกย้อนหลังในหน้า Office ได้
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ราคาทุนรับเข้า (บาท)
                      </label>
                      <input
                        type="number"
                        placeholder="เช่น 380000"
                        value={costPriceInput}
                        onChange={(e) => setCostPriceInput(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        งบเก็บงานตั้งต้น (บาท)
                      </label>
                      <input
                        type="number"
                        placeholder="เช่น 15000"
                        value={repairBudgetInput}
                        onChange={(e) => setRepairBudgetInput(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        วันที่รับรถเข้าสต๊อก
                      </label>
                      <input
                        type="date"
                        value={intakeDateInput}
                        onChange={(e) => setIntakeDateInput(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-bold text-slate-700">
                      แนบเอกสารภายในรถ (สำเนาเล่มทะเบียน, หน้าป้ายภาษี, บุ๊คเซอร์วิส — PDF / รูปภาพ)
                    </label>
                    <input
                      ref={internalDocInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      multiple
                      onChange={handleInternalDocUpload}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={uploadingInternalDoc}
                        onClick={() => internalDocInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl border border-indigo-400 bg-indigo-50 hover:bg-indigo-100 text-indigo-950 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        {uploadingInternalDoc
                          ? 'กำลังอัปโหลดเอกสาร...'
                          : '📁 + เลือกไฟล์เอกสารภายใน (เล่ม/ภาษี/ประวัติ)'}
                      </button>
                      {internalDocsInput.length > 0 && (
                        <span className="text-xs font-bold text-emerald-700">
                          ✓ แนบแล้ว {internalDocsInput.length} ไฟล์
                        </span>
                      )}
                    </div>

                    {internalDocsInput.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {internalDocsInput.map((doc, dIdx) => (
                          <div
                            key={dIdx}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs"
                          >
                            <span className="font-bold text-slate-800 truncate max-w-[200px]">
                              📄 {doc.name}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setInternalDocsInput((prev) => prev.filter((_, i) => i !== dIdx))
                              }
                              className="text-rose-600 hover:text-rose-800 font-extrabold cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-bold text-slate-700">
                    รูปภาพรถ (เลือกได้หลายรูปพร้อมกัน)
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={imageLoading}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2.5 rounded-xl border border-purple-400 bg-purple-50 hover:bg-purple-100 text-purple-950 text-sm font-semibold cursor-pointer transition disabled:opacity-50"
                    >
                      {imageLoading
                        ? 'กำลังย่อและโหลดรูป...'
                        : 'เลือกรูปจากไฟล์ (เลือกได้หลายรูป)'}
                    </button>
                    {imageListInput.length > 0 && (
                      <>
                        <span className="text-xs font-bold text-purple-900">
                          พร้อมบันทึก {imageListInput.length} รูป
                        </span>
                        <button
                          type="button"
                          onClick={handleClearSelectedImages}
                          className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                        >
                          ลบรูปทั้งหมด
                        </button>
                      </>
                    )}
                  </div>

                  {imageListInput.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                                                               {imageListInput.map((src, idx) => (
                        <div
                          key={`${idx}-${src.slice(0, 24)}`}
                          draggable
                          onDragStart={() => setDraggedImageIdx(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (
                              draggedImageIdx !== null &&
                              draggedImageIdx !== idx
                            ) {
                              setImageListInput((prev) =>
                                moveItemInArray(prev, draggedImageIdx, idx)
                              );
                            }
                            setDraggedImageIdx(null);
                          }}
                          onDragEnd={() => setDraggedImageIdx(null)}
                          title="คลิกลากเพื่อสลับตำแหน่งรูปภาพ"
                          className={`relative w-24 h-24 rounded-xl overflow-hidden border-2 bg-slate-100 cursor-grab active:cursor-grabbing transition ${
                            draggedImageIdx === idx
                              ? 'opacity-45 scale-95 border-purple-500'
                              : idx === 0
                              ? 'border-amber-400 ring-2 ring-amber-200'
                              : 'border-purple-200'
                          }`}
                        >
                          <img
                            src={src}
                            alt={`ตัวอย่างรูปรถ ${idx + 1}`}
                            className="w-full h-full object-cover pointer-events-none"
                          />
                          {idx === 0 && (
                            <span className="absolute top-0.5 left-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-purple-950 text-[10px] font-extrabold shadow-xs">
                              รูปปก
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImageAt(idx)}
                            title="ลบรูปนี้"
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold flex items-center justify-center shadow-xs cursor-pointer"
                          >
                            ×
                          </button>

                          <div className="absolute bottom-0 inset-x-0 bg-black/70 flex items-center justify-between px-1 py-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveImage(idx, -1)}
                              title="เลื่อนไปทางซ้าย"
                              className="text-white hover:text-amber-300 disabled:opacity-30 text-xs font-extrabold px-1 cursor-pointer"
                            >
                              ←
                            </button>
                            {idx !== 0 ? (
                              <button
                                type="button"
                                onClick={() => handleSetMainImage(idx)}
                                title="ตั้งเป็นรูปปก (รูปแรก)"
                                className="text-[10px] text-amber-300 hover:underline font-bold cursor-pointer"
                              >
                                ปก
                              </button>
                            ) : (
                              <span className="text-[10px] text-amber-300 font-bold">
                                #1
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={idx === imageListInput.length - 1}
                              onClick={() => handleMoveImage(idx, 1)}
                              title="เลื่อนไปทางขวา"
                              className="text-white hover:text-amber-300 disabled:opacity-30 text-xs font-extrabold px-1 cursor-pointer"
                            >
                              →
                            </button>
                          </div>
                        </div>
                      ))}

                    </div>
                  )}

                  {imageError && (
                    <p className="text-xs text-rose-600 font-medium">{imageError}</p>
                  )}
                </div>

                <div className="sm:col-span-2 lg:col-span-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-slate-700">
                      หมายเหตุเพิ่มเติม / รายละเอียดรถยนต์ (Car Details)
                    </label>
                    <button
                      type="button"
                      onClick={() => setNoteInput(CAR_DETAILS_TEMPLATE)}
                      className="px-2.5 py-1 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-950 text-[11px] font-bold cursor-pointer transition"
                    >
                      + ใส่เทมเพลตรายละเอียดรถ (ขึ้นบรรทัดใหม่)
                    </button>
                  </div>
                  <textarea
                    rows={10}
                    placeholder="พิมพ์รายละเอียดรถยนต์เพิ่มเติม..."

                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-300 text-sm leading-relaxed whitespace-pre-wrap resize-y min-h-[210px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingDb}
                  className="px-4 py-2.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-sm font-bold transition cursor-pointer sm:col-span-2 lg:col-span-4 disabled:opacity-50"
                >
                  {isSavingDb
                    ? 'กำลังบันทึกรถขึ้น Supabase...'
                    : '+ บันทึกรถลงสต๊อกออนไลน์'}
                </button>
              </form>
            </div>
          </section>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <form
            onSubmit={handleApplyTypeAndBudgetSearch}
            className="bg-gradient-to-br from-purple-100 via-purple-50 to-purple-100 text-purple-950 rounded-2xl shadow-xs border border-purple-200/90 overflow-hidden flex"
          >
            <button
              type="button"
              onClick={() => setShowPromoModal(true)}
              title="คลิกดูรูปแก้วน้ำที่ระลึกและรายละเอียดโปรโมชัน"
              className="w-12 sm:w-14 shrink-0 bg-gradient-to-b from-amber-200 via-amber-100 to-purple-200 hover:from-amber-300 hover:to-purple-300 border-r border-amber-300/90 flex flex-col items-center justify-center py-3 px-1 text-purple-950 transition cursor-pointer"
            >
              <span className="text-[11px] font-extrabold tracking-tight text-center leading-tight">
                โปร &amp;
                <br />
                แจกแก้ว
              </span>
            </button>

            <div className="flex-1 p-5 space-y-3.5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-purple-950">
                  ค้นหาตามประเภทรถและเรทผ่อน
                </h2>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetAllFilters}
                    className="text-xs font-bold text-purple-700 hover:text-purple-950 underline cursor-pointer"
                  >
                    ล้างตัวกรอง
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={draftBodyType}
                  onChange={(e) => setDraftBodyType(e.target.value)}
                  aria-label="ประเภทรถ"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-medium border border-purple-200 focus:border-purple-400 focus:outline-none"
                >
                  <option value="all">ประเภทรถ (ทั้งหมด)</option>
                  {BODY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>

                <select
                  value={draftBudget}
                  onChange={(e) => setDraftBudget(e.target.value)}
                  aria-label="งบประมาณ"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-medium border border-purple-200 focus:border-purple-400 focus:outline-none"
                >
                  {BUDGET_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAdvancedSearch((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-800 hover:text-purple-950 transition cursor-pointer"
                >
                  <span>ค้นหาขั้นสูง</span>
                  <span>{showAdvancedSearch ? 'ซ่อน' : 'เพิ่มเติม'}</span>
                </button>
              </div>

              {showAdvancedSearch && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 border-t border-purple-200">
                  <select
                    value={draftBrand}
                    onChange={(e) => setDraftBrand(e.target.value)}
                    aria-label="ยี่ห้อรถ"
                    className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-medium border border-purple-200"
                  >
                    <option value="all">ทุกยี่ห้อ</option>
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>

                  <select
                    value={draftInstallment}
                    onChange={(e) => setDraftInstallment(e.target.value)}
                    aria-label="เรทผ่อนต่อเดือน"
                    className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-medium border border-purple-200"
                  >
                    {INSTALLMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={draftStatus}
                    onChange={(e) =>
                      setDraftStatus(e.target.value as 'all' | CarStatus)
                    }
                    aria-label="สถานะรถ"
                    className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-medium border border-purple-200"
                  >
                    <option value="all">ทุกสถานะ</option>
                    <option value="available">พร้อมขาย</option>
                    <option value="reserved">จองแล้ว</option>
                    {isAdmin && <option value="sold">ขายแล้ว</option>}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-amber-200 hover:bg-amber-300 text-purple-950 border border-amber-300 font-extrabold text-sm flex items-center justify-center gap-2 shadow-2xs transition cursor-pointer"
              >
                <span>ค้นหา</span>
              </button>
            </div>
          </form>

          <form
            onSubmit={handleApplyCodeOrPlateSearch}
            className="bg-gradient-to-br from-purple-100 via-purple-50 to-purple-100 text-purple-950 rounded-2xl p-5 shadow-xs border border-purple-200/90 space-y-3.5"
          >
            <label
              htmlFor="search-code-plate"
              className="block text-base font-extrabold text-purple-950"
            >
              ค้นหาจากรหัสรถหรือทะเบียน
            </label>

            <input
              id="search-code-plate"
              type="text"
              placeholder="กรอกรหัสรถ (เช่น MT-001) เลขทะเบียน หรือรุ่นรถ..."
              value={draftCodeOrPlate}
              onChange={(e) => setDraftCodeOrPlate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-medium border border-purple-200 focus:outline-none focus:ring-2 focus:ring-amber-300"
            />

            <p className="text-xs text-purple-800/85 font-medium">
              ค้นหาด่วนได้ทั้งรหัสประจำรถ ป้ายทะเบียน ยี่ห้อ หรือสีรถ
            </p>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-amber-200 hover:bg-amber-300 text-purple-950 border border-amber-300 font-extrabold text-sm flex items-center justify-center gap-2 shadow-2xs transition cursor-pointer"
            >
              <span>ค้นหา</span>
            </button>
          </form>
        </section>

        <section ref={resultsSectionRef} className="space-y-3">
          {hasActiveFilters && (
            <div className="flex items-center justify-between text-xs text-slate-600 px-1">
              <span>พบรถที่ตรงเงื่อนไข {filteredCars.length} คัน</span>
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="text-purple-800 font-bold hover:underline cursor-pointer"
              >
                แสดงรถทั้งหมด ({visibleBaseCars.length} คัน)
              </button>
            </div>
          )}

          {isLoadingCars ? (
            <div className="bg-white rounded-2xl border border-purple-200 p-10 text-center space-y-2">
              <p className="text-sm font-bold text-purple-950">
                กำลังโหลดรายการรถล่าสุดจากฐานข้อมูล...
              </p>
            </div>
          ) : filteredCars.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
              <p className="text-slate-500">
                {visibleBaseCars.length === 0
                  ? 'ยังไม่มีข้อมูลรถในฐานข้อมูลออนไลน์ (กด "จัดการสต๊อก" ด้านล่างเพื่อเพิ่มรถ)'
                  : 'ไม่พบข้อมูลรถยนต์ที่ตรงกับเงื่อนไขการค้นหา'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="px-4 py-2 rounded-xl bg-purple-900 text-white text-xs font-bold cursor-pointer"
                >
                  ล้างตัวกรองเพื่อดูรถทั้งหมด
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCars.map((car) => {
                const st = STATUS_LABEL[car.status];
                const carImages = getCarImages(car);
                const currentImgIdx =
                  carImages.length > 0
                    ? (cardImageIndexes[car.id] || 0) % carImages.length
                    : 0;
                const displayImg = carImages[currentImgIdx] || '';
                const instFormatted = formatNumberTH(car?.monthly_installment);

                return (
                  <article
                    key={car.id}
                    className={`bg-white rounded-2xl border overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col justify-between ${
                      car.status === 'sold'
                        ? 'border-rose-300 opacity-85'
                        : 'border-purple-200/80'
                    }`}
                  >
                    <div>
                      <div className="bg-purple-950 border-b border-purple-200">
                        <div className="aspect-[16/10] bg-gradient-to-br from-purple-950 via-purple-900 to-purple-950 flex items-center justify-center overflow-hidden relative">
                          {car.car_code && (
                            <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-lg bg-purple-950/90 text-amber-300 border border-amber-400/40 text-xs font-extrabold shadow-xs">
                              {car.car_code}
                            </span>
                          )}

                          {displayImg ? (
                            <>
                              <img
                                src={displayImg}
                                alt={`${car.brand} ${car.model} รูปที่ ${currentImgIdx + 1}`}
                                onClick={() => openCarDetail(car, currentImgIdx)}
                                title="คลิกเพื่อเปิดหน้าดูรูปทั้งหมด รายละเอียด และนัดหมายดูรถ"
                                className="w-full h-full object-cover cursor-pointer"
                              />
                              {!logoBroken && (
                                <img
                                  src={DEALER_INFO.logoSrc}
                                  alt={DEALER_INFO.brandName}
                                  onError={() => setLogoBroken(true)}
                                  className="absolute top-2.5 right-2.5 z-10 w-10 h-10 rounded-xl object-contain bg-purple-950/90 border border-amber-300/60 p-1 shadow-md"
                                />
                              )}
                              {carImages.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCycleCardImage(
                                        car.id,
                                        carImages.length,
                                        -1
                                      );
                                    }}
                                    aria-label="รูปก่อนหน้า"
                                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/55 hover:bg-black/75 text-white text-sm font-bold flex items-center justify-center cursor-pointer"
                                  >
                                    ‹
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCycleCardImage(
                                        car.id,
                                        carImages.length,
                                        1
                                      );
                                    }}
                                    aria-label="รูปถัดไป"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/55 hover:bg-black/75 text-white text-sm font-bold flex items-center justify-center cursor-pointer"
                                  >
                                    ›
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openCarDetail(car, currentImgIdx)}
                                    className="absolute bottom-2 right-2.5 z-10 px-2.5 py-0.5 rounded-md bg-black/70 hover:bg-purple-900 text-white text-[11px] font-bold cursor-pointer transition"
                                  >
                                    {currentImgIdx + 1}/{carImages.length} รูป
                                  </button>
                                </>
                              )}
                            </>
                          ) : (
                            <div
                              onClick={() => openCarDetail(car, 0)}
                              title="คลิกเพื่อเปิดหน้ารายละเอียดและนัดหมายดูรถ"
                              className="flex flex-col items-center justify-center text-center px-4 py-3 cursor-pointer"
                            >
                              {!logoBroken ? (
                                <img
                                  src={DEALER_INFO.logoSrc}
                                  alt={DEALER_INFO.brandName}
                                  onError={() => setLogoBroken(true)}
                                  className="w-20 h-20 rounded-2xl object-contain bg-purple-950 border border-amber-300/50 p-1.5 shadow-md"
                                />
                              ) : (
                                <div className="w-16 h-16 rounded-2xl bg-purple-900 text-amber-300 border border-amber-300/50 flex items-center justify-center font-extrabold text-lg">
                                  MC
                                </div>
                              )}
                              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 mt-2">
                                {DEALER_INFO.brandName}
                              </p>
                              <p className="text-xs font-semibold text-purple-100 mt-0.5 line-clamp-1">
                               {car.brand} {car.model} ({car.year}{car.registration_year ? ` / จดปี ${car.registration_year}` : ''})

                              </p>
                            </div>
                          )}
                        </div>

                        {carImages.length > 1 && (
                          <div className="p-2 bg-purple-950 grid grid-cols-5 gap-1.5">
                            {carImages.slice(0, 9).map((imgSrc, idx) => (
                              <button
                                key={`${car.id}-thumb-${idx}`}
                                type="button"
                                onClick={() => handleSelectCardImage(car.id, idx)}
                                aria-label={`เลือกรูปที่ ${idx + 1}`}
                                className={`aspect-[4/3] rounded-md overflow-hidden border transition cursor-pointer ${
                                  currentImgIdx === idx
                                    ? 'border-amber-300 ring-1 ring-amber-300'
                                    : 'border-purple-700 opacity-75 hover:opacity-100'
                                }`}
                              >
                                <img
                                  src={imgSrc}
                                  alt={`${car.brand} ${car.model} รูปย่อ ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                            {carImages.length > 9 ? (
                              <button
                                type="button"
                                onClick={() => openCarDetail(car, currentImgIdx)}
                                className="aspect-[4/3] rounded-md bg-amber-300 hover:bg-amber-200 text-purple-950 text-[10px] font-extrabold flex items-center justify-center cursor-pointer"
                              >
                                +{carImages.length - 9} รูป
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openCarDetail(car, currentImgIdx)}
                                className="aspect-[4/3] rounded-md bg-purple-900 hover:bg-purple-800 text-amber-300 border border-purple-700 text-[10px] font-extrabold flex items-center justify-center cursor-pointer"
                              >
                                ทั้งหมด
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-purple-800">
                              {car.brand} - ปี {car.year}{car.registration_year ? ` (จดปี ${car.registration_year})` : ''}

                              {car.body_type ? ` - ${car.body_type}` : ''}
                            </p>
                            <h2 className="text-lg font-extrabold text-slate-900 leading-snug">
                              {car.model}
                            </h2>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border shrink-0 ${st.badge}`}
                          >
                            <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                            {st.text}
                          </span>
                        </div>

                                          <div>
                    {car?.discount_price && car?.price && Number(car.discount_price) < Number(car.price) ? (
                      <div>
                        <p className="text-xs text-slate-400 line-through">
                          ราคาปกติ {formatPriceBaht(car.price)}
                        </p>
                        <p className="text-xl font-extrabold text-red-600 leading-tight">
                          {formatPriceBaht(car.discount_price)}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xl font-extrabold text-purple-950">
                        {formatPriceBaht(car?.price)}
                      </p>
                    )}
                    {instFormatted !== null ? (
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        ผ่อนประมาณ {instFormatted} บาท/เดือน
                      </p>
                    ) : null}
                  </div>


                        <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-700 bg-purple-50/50 p-3 rounded-xl border border-purple-100">
                          <span>สี: {car.color || '-'}</span>
                          <span>ไมล์: {formatMileageKm(car?.mileage)}</span>
                          <span>เกียร์: {car.transmission || '-'}</span>
                          <span>ทะเบียน: {car.plate || '-'}</span>
                        </div>

                        {car.note && (
                          <p className="text-xs text-slate-600 whitespace-pre-line line-clamp-4 leading-relaxed">
                            {car.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-1 space-y-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openCarDetail(car, currentImgIdx)}
                          className="flex-1 py-2 px-3 rounded-xl border border-purple-300 text-purple-950 hover:bg-purple-50 text-xs font-bold transition cursor-pointer"
                        >
                          รายละเอียด / ดูรูป ({carImages.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyInquiry(car)}
                          className="flex-1 py-2 px-3 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold transition cursor-pointer"
                        >
                          {copiedId === car.id
                            ? 'คัดลอกข้อความแล้ว!'
                            : 'ก๊อปข้อความทักแชต'}
                        </button>
                      </div>

                      {isAdmin && (
                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                          <select
                            value={car.status}
                            onChange={(e) =>
                              handleStatusChange(
                                car.id,
                                e.target.value as CarStatus
                              )
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          >
                            <option value="available">พร้อมขาย</option>
                            <option value="reserved">จองแล้ว</option>
                            <option value="sold">
                              ขายแล้ว (ซ่อนจากหน้าหลัก)
                            </option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleStartEditCar(car)}
                            className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-purple-950 border border-amber-300 text-xs font-bold cursor-pointer"
                          >
                            แก้ไข ({carImages.length} รูป)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCar(car.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                          >
                            ลบ
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        {isAdmin && (
 <div className="bg-white rounded-3xl border-2 border-purple-300 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-100 pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-800">
                  ADMIN DASHBOARD • ภาพรวมและคิวนัดหมาย
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-950">
                  สถิติสต๊อกรถ & รายการนัดหมายเข้ามาดูรถ ({bookings.length} รายการ)
                </h2>
              </div>
              <button
                type="button"
                onClick={fetchAllFromSupabase}
                className="px-3.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-950 text-xs font-extrabold cursor-pointer transition"
              >
                รีเฟรชข้อมูลล่าสุด
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-emerald-800">
                  รถพร้อมขาย
                </p>
                <p className="text-2xl font-extrabold text-emerald-950 mt-0.5">
                  {cars.filter((c) => c.status === 'available').length}
                </p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-amber-800">
                  รถติดจองแล้ว
                </p>
                <p className="text-2xl font-extrabold text-amber-950 mt-0.5">
                  {cars.filter((c) => c.status === 'reserved').length}
                </p>
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-rose-800">
                  ขายแล้วทั้งหมด
                </p>
                <p className="text-2xl font-extrabold text-rose-950 mt-0.5">
                  {cars.filter((c) => c.status === 'sold').length}
                </p>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-purple-800">
                  นัดหมายรอติดต่อ
                </p>
                <p className="text-2xl font-extrabold text-purple-950 mt-0.5">
                  {bookings.filter((b) => b.status === 'pending').length}
                </p>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-blue-800">
                  คิวเซลส์แบงค์
                </p>
                <p className="text-2xl font-extrabold text-blue-950 mt-0.5">
                  {
                    bookings.filter((b) => b.sales_person.includes('แบงค์'))
                      .length
                  }
                </p>
              </div>
              <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-indigo-800">
                  คิวเซลส์กอล์ฟ
                </p>
                <p className="text-2xl font-extrabold text-indigo-950 mt-0.5">
                  {
                    bookings.filter((b) => b.sales_person.includes('กอล์ฟ'))
                      .length
                  }
                </p>
              </div>
            </div>
            <div className="bg-slate-50 border border-purple-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-extrabold text-purple-950">
                  สถิติยอดกดดูรายละเอียดรถแต่ละคัน (รวมทั้งหมด{' '}
                  {cars
                    .reduce((sum, c) => sum + (Number(c.view_count) || 0), 0)
                    .toLocaleString('th-TH')}{' '}
                  ครั้ง)
                </p>
                <span className="text-[11px] font-semibold text-slate-500">
                  เรียงจากคันที่มีลูกค้าสนใจเปิดดูมากที่สุด
                </span>
              </div>

              {cars.length === 0 ? (
                <p className="text-xs text-slate-500">ยังไม่มีข้อมูลรถในสต๊อก</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                  {[...cars]
                    .sort(
                      (a, b) =>
                        (Number(b.view_count) || 0) -
                        (Number(a.view_count) || 0)
                    )
                    .map((carItem, index) => {
                      const views = Number(carItem.view_count) || 0;
                      return (
                        <div
                          key={carItem.id}
                          className="flex items-center justify-between gap-2 bg-white border border-purple-100 rounded-xl px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              <span className="text-purple-800 mr-1">
                                #{index + 1}
                              </span>
                              {carItem.car_code ? `[${carItem.car_code}] ` : ''}
                              {carItem.brand} {carItem.model} ปี {carItem.year}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {STATUS_LABEL[carItem.status]?.text || 'พร้อมขาย'} •{' '}
                              {formatPriceBaht(carItem.price)}
                            </p>
                          </div>
                          <span className="shrink-0 px-2.5 py-1 rounded-lg bg-purple-100 text-purple-950 font-extrabold text-xs">
                            {views.toLocaleString('th-TH')} ครั้ง
                          </span>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600">
                กรองสถานะนัดหมาย:
              </span>
              {(
                [
                  { value: 'all', label: `ทั้งหมด (${bookings.length})` },
                  {
                    value: 'pending',
                    label: `รอติดต่อกลับ (${bookings.filter((b) => b.status === 'pending').length})`,
                  },
                  {
                    value: 'confirmed',
                    label: `ยืนยันนัดแล้ว (${bookings.filter((b) => b.status === 'confirmed').length})`,
                  },
                  {
                    value: 'completed',
                    label: `เข้ามาดูรถแล้ว (${bookings.filter((b) => b.status === 'completed').length})`,
                  },
                  {
                    value: 'cancelled',
                    label: `ยกเลิก (${bookings.filter((b) => b.status === 'cancelled').length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setBookingFilterStatus(tab.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    bookingFilterStatus === tab.value
                      ? 'bg-purple-900 text-white border-purple-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-purple-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {bookings.filter((b) =>
              bookingFilterStatus === 'all'
                ? true
                : b.status === bookingFilterStatus
            ).length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
                ยังไม่มีรายการนัดหมายในหมวดหมู่นี้
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {bookings
                  .filter((b) =>
                    bookingFilterStatus === 'all'
                      ? true
                      : b.status === bookingFilterStatus
                  )
                  .map((item) => {
                    const stInfo =
                      BOOKING_STATUS_LABEL[item.status] ||
                      BOOKING_STATUS_LABEL.pending;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-extrabold text-purple-900">
                              {item.car_code ? `[${item.car_code}] ` : ''}
                              {item.car_title}
                            </p>
                            {item.car_price ? (
                              <p className="text-[11px] font-semibold text-slate-600">
                                ราคา {formatPriceBaht(item.car_price)}
                              </p>
                            ) : null}
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${stInfo.badge}`}
                          >
                            {stInfo.text}
                          </span>
                        </div>

                        <div className="bg-white rounded-xl p-3 border border-purple-100 text-xs space-y-1 text-slate-700">
                          <p>
                            <strong>ลูกค้า:</strong> {item.customer_name} (
                            <a
                              href={`tel:${item.customer_phone.replace(/[^0-9]/g, '')}`}
                              className="text-blue-600 font-bold underline"
                            >
                              {item.customer_phone}
                            </a>
                            )
                          </p>
                          <p>
                            <strong>วันเวลานัด:</strong> {item.visit_date} |{' '}
                            {item.visit_slot}
                          </p>
                          <p>
                            <strong>เซลส์ดูแล:</strong> {item.sales_person}
                          </p>
                          {item.booking_note && (
                            <p className="text-slate-600">
                              <strong>หมายเหตุ:</strong> {item.booking_note}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 pt-0.5">
                          <select
                            value={item.status}
                            onChange={(e) =>
                              handleUpdateBookingStatus(
                                item.id,
                                e.target.value as BookingStatus
                              )
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                          >
                            <option value="pending">รอติดต่อกลับ</option>
                            <option value="confirmed">ยืนยันนัดแล้ว</option>
                            <option value="completed">เข้ามาดูรถแล้ว</option>
                            <option value="cancelled">ยกเลิกนัด</option>
                          </select>
                          <a
                            href={`tel:${item.customer_phone.replace(/[^0-9]/g, '')}`}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            โทรหาลูกค้า
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteBooking(item.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                          >
                            ลบ
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
         )}
        {localBackupCount > 0 && cars.length === 0 && (
              <div className="bg-amber-50 border border-amber-300 text-purple-950 px-4 py-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold">
                  ตรวจพบข้อมูลรถเดิมที่บันทึกค้างไว้ในเครื่องนี้ {localBackupCount} คัน
                  กดปุ่มด้านขวาเพื่อส่งขึ้นฐานข้อมูลกลาง Supabase ให้เครื่องอื่นเห็นด้วยได้เลย
                </p>
                <button
                  type="button"
                  disabled={isSavingDb}
                  onClick={handleMigrateLocalCarsToSupabase}
                  className="px-4 py-2 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {isSavingDb
                    ? 'กำลังซิงก์ข้อมูล...'
                    : `ซิงก์รถ ${localBackupCount} คันขึ้น Supabase`}
                </button>
              </div>
            )}
{isAdmin && (
    <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl border border-purple-200/80 p-4 shadow-2xs">
                <p className="text-xs text-slate-500 font-medium">รถทั้งหมด</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {summary.total} คัน
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-2xs">
                <p className="text-xs text-emerald-700 font-medium">พร้อมขาย</p>
                <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {summary.available} คัน
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-2xs">
                <p className="text-xs text-amber-700 font-medium">จองแล้ว</p>
                <p className="text-2xl font-extrabold text-amber-700 mt-1">
                  {summary.reserved} คัน
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-2xs">
                <p className="text-xs text-rose-700 font-medium">
                  ขายแล้ว (ซ่อนจากหน้าหลัก)
                </p>
                <p className="text-2xl font-extrabold text-rose-700 mt-1">
                  {summary.sold} คัน
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-purple-50 via-white to-amber-50/70 rounded-2xl border border-purple-300 p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-purple-950">
                    จัดการโปรโมชันและรูปของแจก
                  </h2>
                  <p className="text-xs text-slate-600">
                    แนบรูปแก้วน้ำที่ระลึกหรือรูปแบนเนอร์โปรโมชันเพื่อให้ลูกค้าทุกเครื่องกดดูได้ทันที
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {promoSavedNotice && (
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      บันทึกโปรโมชันขึ้นออนไลน์แล้ว
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={isSavingDb}
                    onClick={handleSavePromoToSupabase}
                    className="px-3.5 py-1.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    บันทึกข้อความโปรโมชัน
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="space-y-2 md:col-span-2">
                  <input
                    type="text"
                    value={promo.title}
                    onChange={(e) =>
                      setPromo((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="หัวข้อโปรโมชัน"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                  />
                  <input
                    type="text"
                    value={promo.headline}
                    onChange={(e) =>
                      setPromo((prev) => ({
                        ...prev,
                        headline: e.target.value,
                      }))
                    }
                    placeholder="ข้อความแถบประกาศด้านบน"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  />
                  <textarea
                    rows={2}
                    value={promo.description}
                    onChange={(e) =>
                      setPromo((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="รายละเอียดของแจก"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  />
                </div>

                <div className="flex flex-col items-center gap-2 bg-white p-3 rounded-xl border border-purple-200">
                  {promo.imageUrl && !promoImgBroken ? (
                    <img
                      src={promo.imageUrl}
                      alt="รูปของแจกโปรโมชัน"
                      onError={() => setPromoImgBroken(true)}
                      className="w-28 h-28 object-cover rounded-xl border border-purple-200"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-xl bg-purple-100 text-purple-800 flex flex-col items-center justify-center text-xs font-bold text-center p-2">
                      <span>ยังไม่มีรูปของแจก</span>
                    </div>
                  )}

                  <input
                    ref={promoFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePromoImageFileChange}
                    className="hidden"
                  />
                  <div className="flex gap-1.5 w-full">
                    <button
                      type="button"
                      onClick={() => promoFileInputRef.current?.click()}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-purple-950 text-xs font-extrabold cursor-pointer"
                    >
                      แนบรูปแก้วน้ำ
                    </button>
                    {promo.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPromo((prev) => ({ ...prev, imageUrl: '' }))
                        }
                        className="py-1.5 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                      >
                        ลบ
                      </button>
                     )}
    </div>
  </div>
</div>
</div>
    </>
  )}

{!isAdmin && (
        <section
          ref={calculatorSectionRef}
          className="bg-white rounded-3xl border border-purple-200 p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-purple-100 pb-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-purple-800">
                INSTALLMENT CALCULATOR - รวม VAT 7%
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 mt-0.5">
                คำนวณค่างวดเบื้องต้น (รวม VAT 7%)
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              *คำนวณรวม VAT 7% แล้ว เงื่อนไขจริงขึ้นอยู่กับไฟแนนซ์และเครดิตผู้เช่าซื้อ
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  ราคารถ (บาท)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={calcPrice}
                  onChange={(e) => setCalcPrice(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  เงินดาวน์ (บาท) - ใส่ 0 หากฟรีดาวน์
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={calcDown}
                  onChange={(e) => setCalcDown(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  ระยะเวลาผ่อน (งวด)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {TERM_MONTH_OPTIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCalcMonths(m)}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        calcMonths === m
                          ? 'bg-purple-900 text-white border-purple-900'
                          : 'bg-purple-50 text-purple-950 border-purple-200 hover:bg-purple-100'
                      }`}
                    >
                      {m} งวด
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  อัตราดอกเบี้ยโดยประมาณ (%/ปี)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.1}
                  value={calcInterest}
                  onChange={(e) => setCalcInterest(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                />
              </div>
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-2xl p-5 space-y-2.5">
              <div className="flex justify-between text-xs text-slate-600">
                <span>ยอดจัดไฟแนนซ์:</span>
                <span className="font-bold text-slate-900">
                  {formatPriceBaht(standaloneFinanceResult.loanAmount, '0 บาท')}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>ระยะเวลาผ่อน:</span>
                <span className="font-bold text-slate-900">
                  {calcMonths} งวด ({calcMonths / 12} ปี)
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>ค่างวดก่อน VAT:</span>
                <span className="font-semibold text-slate-700">
                  {formatNumberTH(standaloneFinanceResult.monthlyBeforeVat) ?? '0'}{' '}
                  บาท/เดือน
                </span>
              </div>
              <div className="pt-2 border-t border-purple-200">
                <p className="text-xs font-bold text-purple-900">
                  ค่างวดโดยประมาณ (รวม VAT 7%)
                </p>
                <p className="text-3xl font-extrabold text-purple-950 mt-0.5">
                  {formatNumberTH(standaloneFinanceResult.monthly) ?? '0'}{' '}
                  <span className="text-sm font-bold text-slate-700">
                    บาท/เดือน
                  </span>
                </p>
              </div>
              <a
                href={DEALER_INFO.lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-center py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
              >
                ปรึกษาจัดไฟแนนซ์ทาง LINE
              </a>
            </div>
          </div>
        </section>
)}
        <section
          ref={guaranteeSectionRef}
          className="bg-gradient-to-br from-purple-950 via-purple-900 to-purple-950 text-white rounded-3xl p-6 sm:p-8 shadow-md border border-purple-800 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-purple-800/80 pb-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                {DEALER_INFO.brandName} GUARANTEE
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                มาตรฐานการรับประกันจาก {DEALER_INFO.shopName}
              </h2>
            </div>
            <span className="inline-flex items-center self-start sm:self-auto px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-xs font-bold">
              ตรวจสอบคุณภาพก่อนส่งมอบทุกคัน
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {GUARANTEE_ITEMS.map((item) => (
              <div
                key={item.title}
                className="bg-white/10 backdrop-blur-xs border border-purple-700/80 rounded-2xl p-4 space-y-1.5"
              >
                <h3 className="text-base font-extrabold text-amber-300">
                  {item.title}
                </h3>
                <p className="text-sm text-purple-100 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          ref={locationSectionRef}
          className="bg-white rounded-3xl border border-purple-200 overflow-hidden shadow-xs"
        >
          <div className="relative h-80 sm:h-96 w-full bg-slate-100">
            <iframe
              title={`แผนที่ ${DEALER_INFO.shopName}`}
              src={DEALER_INFO.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full border-0"
            />

            <div className="hidden sm:block absolute top-4 left-4 z-10 max-w-xs bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 p-3.5 shadow-md space-y-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 leading-snug">
                  {DEALER_INFO.shopName} ({DEALER_INFO.brandName})
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {DEALER_INFO.location}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <a
                  href={DEALER_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
                >
                  <span>เปิดใน Maps</span>
                </a>
                <span className="text-[11px] text-slate-500 font-medium">
                  {DEALER_INFO.openHours}
                </span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-purple-50/70 border-t border-purple-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <p className="text-slate-700 font-medium">
              <strong className="text-purple-950">โลเคชั่นร้าน:</strong>{' '}
              {DEALER_INFO.location}
            </p>
            <a
              href={DEALER_INFO.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold transition shrink-0"
            >
              เปิดใน Maps ({DEALER_INFO.mapsUrl})
            </a>
          </div>
        </section>
      </main>

      <footer className="bg-purple-950 text-purple-200 border-t border-purple-900 mt-8">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-center sm:text-left space-y-0.5">
            <p className="font-bold text-white">
              2026 {DEALER_INFO.shopName} ({DEALER_INFO.brandName})
            </p>
            <p className="text-purple-300/80">{DEALER_INFO.location}</p>
            <p className="text-amber-300/95 font-semibold">
              ติดต่อสอบถาม: {DEALER_INFO.phones[0].display} (
              {DEALER_INFO.phones[0].name}) | {DEALER_INFO.phones[1].display} (
              {DEALER_INFO.phones[1].name})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleToggleAdminButton}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                isAdmin
                  ? 'bg-amber-300 hover:bg-amber-200 text-purple-950 border-amber-400 font-bold'
                  : 'bg-purple-900/70 hover:bg-purple-800 text-purple-300 border-purple-800/90'
              }`}
            >
              {isAdmin ? 'ล็อกสิทธิ์จัดการสต็อก' : 'จัดการสต็อก'}
            </button>
            <a
              href="/office"
              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-purple-900/70 hover:bg-purple-800 text-purple-300 border border-purple-800/90 transition"
            >
              ระบบสำนักงาน (Office)
            </a>
          </div>


        </div>
      </footer>

      {isAdmin && editingCarId && (
        <div
                className="fixed inset-0 z-50 bg-black/55 flex items-start justify-center p-4 py-6 overflow-y-auto"
         
        >
          <form
            onSubmit={handleSaveEditedCar}
            className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl border border-purple-200 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-purple-950">
                  แก้ไขข้อมูลรถในสต๊อก (อัปเดตขึ้น Supabase ทันที)
                </h3>
                <p className="text-xs text-slate-500">
                  อัปเดตรายละเอียด ราคา สถานะ และรูปภาพหลายรูปของรถคันนี้
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCarId(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                ปิด
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  รหัสรถ
                </label>
                <input
                  type="text"
                  value={editCarCode}
                  onChange={(e) => setEditCarCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ประเภทรถ
                </label>
                <select
                  value={editBodyType}
                  onChange={(e) => setEditBodyType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {BODY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ยี่ห้อ
                </label>
                <input
                  type="text"
                  required
                  value={editBrand}
                  onChange={(e) => setEditBrand(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  รุ่นรถ
                </label>
                <input
                  type="text"
                  required
                  value={editModel}
                  onChange={(e) => setEditModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ปี ค.ศ.
                </label>
                <input
                  type="number"
                  value={editYear}
                  onChange={(e) => setEditYear(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ปีที่จดทะเบียน (ค.ศ.)
                  </label>
                  <input
                    type="number"
                    placeholder="เช่น 2024"
                    value={editRegYear}
                    onChange={(e) => setEditRegYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  สีรถ
                </label>
                <input
                  type="text"
                  value={editColor}
                  onChange={(e) => setEditColor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  เลขไมล์ (กม.)
                </label>
                <input
                  type="number"
                  value={editMileage}
                  onChange={(e) => setEditMileage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ราคาขาย (บาท)
                </label>
                <input
                  type="number"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
                              <div>
                  <label className="block text-xs font-bold text-rose-600 mb-1">
                    ราคาส่วนลด/โปรฯ (บาท - ถ้ามี)
                  </label>
                  <input
                    type="number"
                    placeholder="เว้นว่างหากขายราคาปกติ"
                    value={editDiscountPrice}
                    onChange={(e) => setEditDiscountPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-rose-300 text-sm font-bold text-rose-600"
                  />
                </div>


              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ผ่อน/เดือนโดยประมาณ (บาท)
                </label>
                <input
                  type="number"
                  value={editInstallment}
                  onChange={(e) => setEditInstallment(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  สถานะรถ
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as CarStatus)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="available">พร้อมขาย</option>
                  <option value="reserved">จองแล้ว</option>
                  <option value="sold">ขายแล้ว (ซ่อนจากหน้าหลัก)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  เกียร์
                </label>
                <input
                  type="text"
                  value={editTransmission}
                  onChange={(e) => setEditTransmission(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  เชื้อเพลิง
                </label>
                <input
                  type="text"
                  value={editFuel}
                  onChange={(e) => setEditFuel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  เลขทะเบียน
                </label>
                <input
                  type="text"
                  value={editPlate}
                  onChange={(e) => setEditPlate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  รูปภาพรถ ({editImages.length} รูป)
                </label>
                <input
                  ref={editFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleEditImageFileChange}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={editImageLoading}
                    onClick={() => editFileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl border border-purple-400 bg-purple-50 hover:bg-purple-100 text-purple-950 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {editImageLoading
                      ? 'กำลังโหลดรูป...'
                      : '+ เพิ่มรูปเพิ่ม (เลือกได้หลายรูป)'}
                  </button>
                  {editImages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEditImages([])}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                    >
                      ลบรูปทั้งหมด
                    </button>
                  )}
                </div>

                {editImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1 max-h-48 overflow-y-auto">
                                                          {editImages.map((src, idx) => (
                      <div
                        key={`${idx}-${src.slice(0, 24)}`}
                        draggable
                        onDragStart={() => setDraggedEditImageIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (
                            draggedEditImageIdx !== null &&
                            draggedEditImageIdx !== idx
                          ) {
                            setEditImages((prev) =>
                              moveItemInArray(prev, draggedEditImageIdx, idx)
                            );
                          }
                          setDraggedEditImageIdx(null);
                        }}
                        onDragEnd={() => setDraggedEditImageIdx(null)}
                        title="คลิกลากเพื่อสลับตำแหน่งรูปภาพ"
                        className={`relative w-24 h-24 rounded-xl overflow-hidden border-2 bg-slate-100 cursor-grab active:cursor-grabbing transition ${
                          draggedEditImageIdx === idx
                            ? 'opacity-45 scale-95 border-purple-500'
                            : idx === 0
                            ? 'border-amber-400 ring-2 ring-amber-200'
                            : 'border-purple-200'
                        }`}
                      >
                        <img
                          src={src}
                          alt={`รูปรถที่ ${idx + 1}`}
                          className="w-full h-full object-cover pointer-events-none"
                        />
                        {idx === 0 && (
                          <span className="absolute top-0.5 left-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-purple-950 text-[10px] font-extrabold shadow-xs">
                            รูปปก
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveEditImageAt(idx)}
                          title="ลบรูปนี้"
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold flex items-center justify-center shadow-xs cursor-pointer"
                        >
                          ×
                        </button>

                        <div className="absolute bottom-0 inset-x-0 bg-black/70 flex items-center justify-between px-1 py-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveEditImage(idx, -1)}
                            title="เลื่อนไปทางซ้าย"
                            className="text-white hover:text-amber-300 disabled:opacity-30 text-xs font-extrabold px-1 cursor-pointer"
                          >
                            ←
                          </button>
                          {idx !== 0 ? (
                            <button
                              type="button"
                              onClick={() => handleSetMainEditImage(idx)}
                              title="ตั้งเป็นรูปปก (รูปแรก)"
                              className="text-[10px] text-amber-300 hover:underline font-bold cursor-pointer"
                            >
                              ปก
                            </button>
                          ) : (
                            <span className="text-[10px] text-amber-300 font-bold">
                              #1
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={idx === editImages.length - 1}
                            onClick={() => handleMoveEditImage(idx, 1)}
                            title="เลื่อนไปทางขวา"
                            className="text-white hover:text-amber-300 disabled:opacity-30 text-xs font-extrabold px-1 cursor-pointer"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    ))}


                  </div>
                )}

                {editImageError && (
                  <p className="text-xs text-rose-600 font-medium">
                    {editImageError}
                  </p>
                )}
              </div>
{/* แนบเอกสารภายในรถ (เฉพาะพนักงาน) */}
<div className="sm:col-span-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
  <div className="flex flex-wrap items-center justify-between gap-2">
    <div>
      <p className="text-xs font-bold text-indigo-950">
        📁 เอกสารภายใน (เฉพาะพนักงาน — ไม่แสดงบนหน้าเว็บลูกค้า)
      </p>
      <p className="text-[11px] text-slate-600">
        อัปโหลดสำเนาเล่มทะเบียน, หน้าป้ายภาษี, บุ๊คเซอร์วิส (รองรับไฟล์รูปภาพ และ PDF)
      </p>
    </div>
    <label className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
      {isUploadingEditDoc ? 'กำลังอัปโหลด...' : '+ เลือกไฟล์อัปโหลด'}
      <input
        type="file"
        multiple
        accept="image/*,.pdf"
        onChange={handleUploadEditDocs}
        disabled={isUploadingEditDoc}
        className="hidden"
      />
    </label>
  </div>

  {editInternalDocs.length > 0 && (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {editInternalDocs.map((doc, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs"
        >
          <a
            href={doc.url}
            target="_blank"
            rel="noreferrer"
            className="truncate font-medium text-indigo-700 hover:underline"
          >
            📄 {doc.name}
          </a>
          <button
            type="button"
            onClick={() => handleRemoveEditDoc(idx)}
            className="ml-2 shrink-0 font-semibold text-rose-600 hover:text-rose-800"
          >
            ลบ
          </button>
        </div>
      ))}
    </div>
  )}
</div>

              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-700">
                    หมายเหตุเพิ่มเติม / รายละเอียดรถยนต์ (Car Details)
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditNote(CAR_DETAILS_TEMPLATE)}
                    className="px-2.5 py-1 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-950 text-[11px] font-bold cursor-pointer transition"
                  >
                    + ใส่เทมเพลตรายละเอียดรถ (ขึ้นบรรทัดใหม่)
                  </button>
                </div>
                <textarea
                  rows={12}
                  placeholder={CAR_DETAILS_TEMPLATE}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-300 text-sm leading-relaxed whitespace-pre-wrap resize-y min-h-[240px]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingCarId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isSavingDb}
                className="px-5 py-2 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                {isSavingDb
                  ? 'กำลังบันทึก...'
                  : `บันทึกการแก้ไข (${editImages.length} รูป)`}
              </button>
            </div>
          </form>
        </div>
      )}

      {showPromoModal && (
        <div
          className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowPromoModal(false)}
        >
          <div
            className="bg-gradient-to-b from-purple-50 to-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-purple-200 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-200 text-purple-950 border border-amber-300">
                  {promo.sideLabel}
                </span>
                <h3 className="text-lg font-extrabold text-purple-950 mt-2">
                  {promo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="px-2.5 py-1 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-900 text-sm font-bold cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>

            {promo.imageUrl && !promoImgBroken ? (
              <div className="rounded-2xl overflow-hidden border-2 border-amber-300/80 bg-white shadow-xs">
                <img
                  src={promo.imageUrl}
                  alt={promo.title}
                  onError={() => setPromoImgBroken(true)}
                  className="w-full max-h-72 object-contain bg-purple-950/5"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-100 via-white to-amber-100 p-6 flex flex-col items-center justify-center text-center">
                <p className="text-sm font-extrabold text-purple-950">
                  แก้วน้ำที่ระลึก {DEALER_INFO.brandName}
                </p>
                <p className="text-xs text-purple-800 mt-0.5">
                  ของขวัญพิเศษสำหรับลูกค้าที่ออกรถกับทางร้าน
                </p>
              </div>
            )}

            <p className="text-sm text-slate-700 font-medium leading-relaxed">
              {promo.description}
            </p>

            <ul className="space-y-2 text-sm text-slate-800 bg-white p-4 rounded-xl border border-purple-200/80">
              {promo.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2 font-medium">
                  <span className="text-amber-500 font-extrabold">*</span>
                  <span>{perk}</span>
                </li>
              ))}
            </ul>

            <p className="text-xs text-slate-500">
              *ของแถมมีจำนวนจำกัด เงื่อนไขเป็นไปตามที่ทางร้านกำหนด
            </p>

            <div className="flex gap-2 pt-1">
              <a
                href={DEALER_INFO.lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-center py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition"
              >
                ทัก LINE รับสิทธิ์โปรแจกแก้วน้ำ
              </a>
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="px-4 py-2.5 rounded-xl border border-purple-300 text-purple-950 text-sm font-bold cursor-pointer"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCar && (
        <div className="fixed inset-0 z-40 bg-purple-950/85 backdrop-blur-xs overflow-y-auto">
          <div className="min-h-screen max-w-6xl mx-auto px-4 py-6 space-y-6">
            <div className="bg-white rounded-2xl border border-purple-200 px-4 py-3.5 shadow-md flex flex-wrap items-center justify-between gap-3 sticky top-2 z-20">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={closeCarDetail}

                  className="px-3.5 py-2 rounded-xl bg-purple-950 hover:bg-purple-900 text-amber-300 text-xs font-extrabold transition cursor-pointer shrink-0"
                >
                  ← กลับหน้าสต๊อกหลัก
                </button>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-purple-800 truncate">
                    {selectedCar.car_code ? `${selectedCar.car_code} - ` : ''}
                    {selectedCar.brand} ปี {selectedCar.year}
                  </p>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-950 truncate">
                    {selectedCar.model}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                    STATUS_LABEL[selectedCar.status].badge
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      STATUS_LABEL[selectedCar.status].dot
                    }`}
                  />
                  {STATUS_LABEL[selectedCar.status].text}
                </span>
                <button
                  type="button"
                 onClick={closeCarDetail}

                  className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  ปิดหน้านี้
                </button>
                                <button
                  type="button"
                  onClick={() => handleShareCarLink(selectedCar)}
                  className="px-3.5 py-2 rounded-xl bg-amber-300 hover:bg-amber-400 text-purple-950 border border-amber-400 text-xs font-extrabold transition cursor-pointer"
                >
                  {copiedShareId === selectedCar.id
                    ? 'คัดลอกลิงก์รถแล้ว!'
                    : 'แชร์ลิงก์รถคันนี้'}
                </button>

              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-2xl border border-purple-200 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-purple-950">
                      รูปภาพรถยนต์ทั้งหมด ({selectedCarImages.length} รูป)
                    </h3>
                    {selectedCarImages.length > 0 && (
                      <span className="text-xs font-bold text-slate-500">
                        รูปที่ {modalImageIndex + 1} จาก {selectedCarImages.length}
                      </span>
                    )}
                  </div>

                  {activeModalImage ? (
                    <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-purple-950 border border-purple-200 relative">
                      <img
                        src={activeModalImage}
                        alt={`${selectedCar.brand} ${selectedCar.model} รูปที่ ${modalImageIndex + 1}`}
                        className="w-full h-full object-contain bg-purple-950"
                      />
                      {!logoBroken && (
                        <img
                          src={DEALER_INFO.logoSrc}
                          alt={DEALER_INFO.brandName}
                          onError={() => setLogoBroken(true)}
                          className="absolute top-3 right-3 w-12 h-12 rounded-xl object-contain bg-purple-950/90 border border-amber-300/60 p-1 shadow-md"
                        />
                      )}
                      {selectedCarImages.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setModalImageIndex(
                                (prev) =>
                                  (prev - 1 + selectedCarImages.length) %
                                  selectedCarImages.length
                              )
                            }
                            aria-label="ดูรูปก่อนหน้า"
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white text-lg font-bold flex items-center justify-center cursor-pointer"
                          >
                            ‹
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModalImageIndex(
                                (prev) => (prev + 1) % selectedCarImages.length
                              )
                            }
                            aria-label="ดูรูปถัดไป"
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white text-lg font-bold flex items-center justify-center cursor-pointer"
                          >
                            ›
                          </button>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="aspect-[16/10] rounded-2xl bg-gradient-to-br from-purple-950 via-purple-900 to-purple-950 text-white flex flex-col items-center justify-center p-6 text-center">
                      {!logoBroken && (
                        <img
                          src={DEALER_INFO.logoSrc}
                          alt={DEALER_INFO.brandName}
                          onError={() => setLogoBroken(true)}
                          className="w-20 h-20 rounded-2xl object-contain bg-purple-950 border border-amber-300/60 p-1.5 mb-2"
                        />
                      )}
                      <p className="text-sm font-extrabold text-amber-300">
                        {DEALER_INFO.brandName}
                      </p>
                      <p className="text-xs text-purple-200 mt-1">
                        ยังไม่ได้อัปโหลดรูปภาพสำหรับรถคันนี้
                      </p>
                    </div>
                  )}

                  {selectedCarImages.length > 1 && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                      {selectedCarImages.map((imgSrc, idx) => (
                        <button
                          key={`${idx}-${imgSrc.slice(0, 24)}`}
                          type="button"
                          onClick={() => setModalImageIndex(idx)}
                          className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                            modalImageIndex === idx
                              ? 'border-purple-700 ring-2 ring-amber-300'
                              : 'border-slate-200 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={imgSrc}
                            alt={`รูปย่อที่ ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-purple-200 p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-purple-100 pb-3">
                    <div>
                      <p className="text-xs font-bold text-purple-800">
                        {selectedCar.brand} - ปี {selectedCar.year}
                        {selectedCar.body_type ? ` - ${selectedCar.body_type}` : ''}
                      </p>
                      <h3 className="text-xl font-extrabold text-slate-950">
                        {selectedCar.model}
                      </h3>
                    </div>
                                  <div className="text-right">
                {selectedCar?.discount_price && selectedCar?.price && Number(selectedCar.discount_price) < Number(selectedCar.price) ? (
                  <div>
                    <p className="text-sm text-slate-400 line-through">
                      ราคาปกติ {formatPriceBaht(selectedCar.price)}
                    </p>
                    <p className="text-2xl font-extrabold text-red-600 leading-tight">
                      {formatPriceBaht(selectedCar.discount_price)}
                    </p>
                  </div>
                ) : (
                  <p className="text-2xl font-extrabold text-purple-950">
                    {formatPriceBaht(selectedCar?.price)}
                  </p>
                )}
                {formatNumberTH(selectedCar?.monthly_installment) !== null ? (
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">
                    ผ่อนประมาณ{' '}
                    {formatNumberTH(selectedCar?.monthly_installment)}{' '}
                    บาท/เดือน
                  </p>
                ) : null}
              </div>

                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm text-slate-700 bg-purple-50/50 p-4 rounded-xl border border-purple-100">
                    <p>
                      <strong>รหัสรถ:</strong> {selectedCar.car_code || '-'}
                    </p>
                    <p>
                      <strong>สี:</strong> {selectedCar.color || '-'}
                    </p>
                    <p>
                      <strong>เลขไมล์:</strong>{' '}
                      {formatMileageKm(selectedCar?.mileage)}
                    </p>
                    <p>
                      <strong>เกียร์:</strong> {selectedCar.transmission || '-'}
                    </p>
                    <p>
                      <strong>เชื้อเพลิง:</strong> {selectedCar.fuel || '-'}
                    </p>
                    <p>
                      <strong>ทะเบียน:</strong> {selectedCar.plate || '-'}
                    </p>
                    {selectedCar.note && (
                      <div className="col-span-2 sm:col-span-3 pt-2 border-t border-purple-100 space-y-1">
                        <strong className="block">รายละเอียดเพิ่มเติม:</strong>
                        <p className="whitespace-pre-line leading-relaxed text-slate-800">
                          {selectedCar.note}
                        </p>
                      </div>
                    )}
                  </div>

                  {(Number(selectedCar.price) || 0) > 0 && (
                    <div className="bg-purple-50/80 border border-purple-200 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-extrabold text-purple-950">
                          คำนวณค่างวดเบื้องต้น (รวม VAT 7%)
                        </h4>
                        <span className="text-xs text-purple-800 font-semibold">
                          ราคารถ {formatPriceBaht(selectedCar?.price)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            เงินดาวน์ (บาท)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={Number(selectedCar.price) || 0}
                            step={1000}
                            value={modalDownPayment}
                            onChange={(e) => setModalDownPayment(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            ดอกเบี้ยโดยประมาณ (%/ปี)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            step={0.1}
                            value={modalInterest}
                            onChange={(e) => setModalInterest(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          เลือกจำนวนงวดผ่อน
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                          {TERM_MONTH_OPTIONS.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setModalMonths(m)}
                              className={`py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                                modalMonths === m
                                  ? 'bg-purple-900 text-white border-purple-900'
                                  : 'bg-white text-purple-950 border-purple-200 hover:bg-purple-100'
                              }`}
                            >
                              {m} งวด
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-purple-200">
                        <div className="text-xs text-slate-600 space-y-0.5">
                          <p>
                            ยอดจัด:{' '}
                            <strong className="text-slate-900">
                              {formatPriceBaht(
                                modalFinanceResult.loanAmount,
                                '0 บาท'
                              )}
                            </strong>
                          </p>
                          <p>
                            ก่อน VAT:{' '}
                            <span>
                              {formatNumberTH(
                                modalFinanceResult.monthlyBeforeVat
                              ) ?? '0'}{' '}
                              บาท/เดือน
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-purple-900 font-bold block">
                            ผ่อนประมาณ (รวม VAT 7%)
                          </span>
                          <span className="text-xl font-extrabold text-purple-950">
                            {formatNumberTH(modalFinanceResult.monthly) ?? '0'}{' '}
                            บาท/เดือน
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyInquiry(selectedCar, {
                          downPayment: Number(modalDownPayment) || 0,
                          months: modalMonths,
                          monthly: modalFinanceResult.monthly,
                        })
                      }
                      className="flex-1 py-2.5 px-4 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      {copiedId === selectedCar.id
                        ? 'คัดลอกข้อความพร้อมยอดผ่อนแล้ว!'
                        : 'ก๊อปข้อความทักแชต (แนบยอดผ่อน)'}
                    </button>
                    <a
                      href={DEALER_INFO.lineUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold"
                    >
                      เปิด LINE
                    </a>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <form
                  onSubmit={handleConfirmBooking}
                  className="bg-white rounded-2xl border-2 border-amber-300 p-5 shadow-md space-y-3.5"
                >
                  <div className="border-b border-purple-100 pb-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-200 text-purple-950">
                      BOOK TEST DRIVE / VISIT
                    </span>
                    <h3 className="text-lg font-extrabold text-purple-950 mt-1.5">
                      นัดหมายเข้ามาดูรถคันนี้
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      จองคิวดูรถล่วงหน้าที่ {DEALER_INFO.shopName} (
                      {DEALER_INFO.openHours})
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      ชื่อผู้ติดต่อ *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="เช่น คุณสมชาย"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      เบอร์โทรศัพท์ *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="เช่น 08x-xxx-xxxx"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        วันที่ต้องการเข้ามาดูรถ *
                      </label>
                      <input
                        type="date"
                        required
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ช่วงเวลา
                      </label>
                      <select
                        value={visitSlot}
                        onChange={(e) => setVisitSlot(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        {VISIT_TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      เลือกเซลส์ที่ต้องการนัดหมาย
                    </label>
                    <select
                      value={salesPerson}
                      onChange={(e) => setSalesPerson(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="แบงค์ (082-853-3440)">
                        แบงค์ - 082-853-3440
                      </option>
                      <option value="กอล์ฟ (094-226-4455)">
                        กอล์ฟ - 094-226-4455
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      หมายเหตุ / คำขอเพิ่มเติม
                    </label>
                    <input
                      type="text"
                      placeholder="เช่น อยากปรึกษาไฟแนนซ์ / เทิร์นรถคันเก่า"
                      value={bookingNote}
                      onChange={(e) => setBookingNote(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-300 hover:bg-amber-400 text-purple-950 border border-amber-400 text-sm font-extrabold transition cursor-pointer"
                  >
                    ยืนยันนัดหมายเข้ามาดูรถ
                  </button>

                  {bookingSubmittedText && (
                    <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3.5 space-y-2.5">
                      <p className="text-xs font-extrabold text-emerald-900">
                        บันทึกข้อมูลนัดหมายเรียบร้อยแล้ว! สามารถก๊อปข้อความหรือทัก LINE ส่งยืนยันได้ทันที
                      </p>
                      <pre className="text-[11px] text-slate-800 bg-white p-2.5 rounded-lg border border-emerald-200 whitespace-pre-wrap font-sans">
                        {bookingSubmittedText}
                      </pre>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleCopyBookingText}
                          className="flex-1 py-2 px-3 rounded-lg bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold cursor-pointer"
                        >
                          {copiedBooking
                            ? 'ก๊อปใบจองนัดหมายแล้ว!'
                            : 'ก๊อปข้อความนัดหมาย'}
                        </button>
                        <a
                          href={DEALER_INFO.lineUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          ทัก LINE ร้าน
                        </a>
                      </div>
                    </div>
                  )}
                </form>

                <div className="bg-white rounded-2xl border border-purple-200 p-4 shadow-xs space-y-2 text-xs text-slate-700">
                  <p className="font-extrabold text-purple-950">
                    สถานที่นัดหมายดูรถ
                  </p>
                  <p className="leading-relaxed">{DEALER_INFO.location}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={DEALER_INFO.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold"
                    >
                      เปิดแผนที่นำทาง
                    </a>
                    <a
                      href={DEALER_INFO.phones[0].href}
                      className="px-3 py-1.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-purple-950 font-extrabold"
                    >
                      โทร {DEALER_INFO.phones[0].display} (
                      {DEALER_INFO.phones[0].name})
                    </a>
                    <a
                      href={DEALER_INFO.phones[1].href}
                      className="px-3 py-1.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-purple-950 font-extrabold"
                    >
                      โทร {DEALER_INFO.phones[1].display} (
                      {DEALER_INFO.phones[1].name})
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPasscodeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowPasscodeModal(false)}
        >
          <form
            onSubmit={handleUnlockSubmit}
            className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-slate-950">
              ปลดล็อกโหมดจัดการสต๊อก
            </h3>
            <p className="text-xs text-slate-600">
              กรอกรหัสผ่านสำหรับจัดการรายการรถของ {DEALER_INFO.shopName}
            </p>
                          <div className="relative">
                <input
                  type={showPasscode ? 'text' : 'password'}
                  autoFocus
                  placeholder="กรอกรหัสผ่าน"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  className="w-full pl-3.5 pr-14 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-purple-800 hover:text-purple-950 px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 cursor-pointer"
                >
                  {showPasscode ? 'ซ่อน' : 'ดูรหัส'}
                </button>
              </div>

             
            {passcodeError && (
              <p className="text-xs text-rose-600 font-semibold">
                {passcodeError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasscodeModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-sm font-bold cursor-pointer"
              >
                ยืนยัน
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}