'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type CarStatus = 'available' | 'reserved' | 'sold';

interface Car {
  id: string;
  brand: string;
  model: string;
  year: number;
  license_plate: string | null;
  color: string | null;
  price: number | null;
  status: CarStatus;
  notes: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  details: string | null;
  down_payment: number | null;
  monthly_installment: number | null;
  installment_months: number | null;
  created_at: string;
}

// ปรับแก้ข้อมูลติดต่อของเต็นท์ได้ที่นี่
const DEALER_INFO = {
  brandName: 'MATUROD CAR CENTER',
  shopName: 'มธุรส รถมือสอง',
  location: 'ศูนย์รถยนต์ศรีเมืองรัชดา 620 บุคคโล ธนบุรี กทม.',
  phoneDisplay: '082-853-3440',
  phoneHref: 'tel:0828533440',
  lineUrl: 'https://line.me/ti/p/~0828533440',
};

function getCarImages(car: Car): string[] {
  if (car.image_urls && car.image_urls.length > 0) {
    return car.image_urls;
  }
  if (car.image_url) {
    return [car.image_url];
  }
  return [];
}

export default function CustomerStorefrontPage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchText, setSearchText] = useState('');
  const [maxMonthly, setMaxMonthly] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal ดูรายละเอียดรถ + แกลเลอรีรูป
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  async function fetchAvailableCars() {
    setLoading(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('cars')
      .select('*')
      .eq('status', 'available')
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMsg(`โหลดรายการรถไม่สำเร็จ: ${error.message}`);
    } else {
      setCars((data as Car[]) || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchAvailableCars();
  }, []);

  function openCarModal(car: Car) {
    setSelectedCar(car);
    setActiveImageIndex(0);
  }

  function buildInquiryText(car: Car) {
    const priceText = car.price ? `${car.price.toLocaleString()} บาท` : 'สอบถามราคา';
    const monthlyText = car.monthly_installment
      ? `ผ่อนประมาณ ${car.monthly_installment.toLocaleString()} บาท/เดือน`
      : '';
    return `สวัสดีครับ/ค่ะ สนใจรถ ${car.brand} ${car.model} ปี ${car.year} (${priceText}${
      monthlyText ? ` • ${monthlyText}` : ''
    }) จาก ${DEALER_INFO.shopName} ขอรายละเอียดเพิ่มเติมครับ`;
  }

  async function handleCopyInquiry(car: Car) {
    try {
      await navigator.clipboard.writeText(buildInquiryText(car));
      setCopiedId(car.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  }

  const filteredCars = useMemo(() => {
    return cars.filter((car) => {
      const q = searchText.toLowerCase().trim();
      const matchQuery =
        !q ||
        car.brand.toLowerCase().includes(q) ||
        car.model.toLowerCase().includes(q) ||
        (car.color || '').toLowerCase().includes(q) ||
        (car.notes || '').toLowerCase().includes(q) ||
        (car.details || '').toLowerCase().includes(q);

      let matchInstallment = true;
      if (maxMonthly !== 'all') {
        const limit = Number(maxMonthly);
        matchInstallment =
          car.monthly_installment !== null && car.monthly_installment <= limit;
      }

      return matchQuery && matchInstallment;
    });
  }, [cars, searchText, maxMonthly]);

  const modalImages = selectedCar ? getCarImages(selectedCar) : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* แถบด้านบน */}
      <header className="bg-gradient-to-r from-purple-950 via-purple-900 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-purple-300">
              {DEALER_INFO.brandName}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold">{DEALER_INFO.shopName}</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={DEALER_INFO.phoneHref}
              className="bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium px-3 py-2 rounded-xl transition"
            >
              โทร {DEALER_INFO.phoneDisplay}
            </a>
            <Link
              href="/admin"
              className="bg-purple-600 hover:bg-purple-500 text-white text-xs sm:text-sm font-medium px-3 py-2 rounded-xl transition"
            >
              หลังบ้าน
            </Link>
          </div>
        </div>

        {/* แบนเนอร์ต้อนรับลูกค้า */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 pt-2">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-medium px-3 py-0.5 rounded-full">
                รถพร้อมขายอัปเดตสดใหม่
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold">
                เลือกรถมือสองคุณภาพดี จัดไฟแนนซ์ง่าย
              </h2>
              <p className="text-sm text-purple-100/85">
                {DEALER_INFO.location} • ตรวจเช็กสภาพก่อนส่งมอบ ปรึกษาค่างวดได้ฟรี
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={DEALER_INFO.lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm px-4 py-2.5 rounded-xl transition"
              >
                ทัก LINE สอบถาม
              </a>
              <a
                href={DEALER_INFO.phoneHref}
                className="bg-white text-purple-950 hover:bg-purple-50 font-semibold text-sm px-4 py-2.5 rounded-xl transition"
              >
                โทรปรึกษาฝ่ายขาย
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* เนื้อหาหลัก */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* แถบค้นหาและกรองค่างวด */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="text-sm text-slate-600">
            พบรถพร้อมขาย{' '}
            <span className="font-bold text-purple-800">{filteredCars.length}</span> คัน
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
            <input
              type="text"
              placeholder="ค้นหายี่ห้อ รุ่น สี หรือรายละเอียด..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-purple-600"
            />
            <select
              value={maxMonthly}
              onChange={(e) => setMaxMonthly(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
            >
              <option value="all">ค่างวดทั้งหมด</option>
              <option value="5000">ผ่อนไม่เกิน 5,000 บ./ด.</option>
              <option value="7000">ผ่อนไม่เกิน 7,000 บ./ด.</option>
              <option value="10000">ผ่อนไม่เกิน 10,000 บ./ด.</option>
              <option value="15000">ผ่อนไม่เกิน 15,000 บ./ด.</option>
            </select>
          </div>
        </section>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {errorMsg}
          </div>
        )}

        {/* รายการการ์ดรถ */}
        {loading ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            กำลังโหลดรายการรถพร้อมขาย...
          </div>
        ) : filteredCars.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 text-center py-16 px-4 space-y-2">
            <p className="text-slate-700 font-medium">
              ไม่พบรถพร้อมขายที่ตรงกับคำค้นหาหรือค่างวดที่เลือก
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchText('');
                setMaxMonthly('all');
              }}
              className="text-sm text-purple-700 hover:underline font-medium cursor-pointer"
            >
              ล้างตัวกรองเพื่อดูรถทั้งหมด
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCars.map((car) => {
              const imgs = getCarImages(car);
              return (
                <article
                  key={car.id}
                  className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition"
                >
                  {/* รูปปก */}
                  <div
                    onClick={() => openCarModal(car)}
                    className="relative h-52 bg-slate-100 cursor-pointer overflow-hidden group"
                  >
                    {imgs.length > 0 ? (
                      <img
                        src={imgs[0]}
                        alt={`${car.brand} ${car.model}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                        รออัปโหลดรูปภาพ
                      </div>
                    )}

                    <span className="absolute top-3 left-3 bg-emerald-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow">
                      พร้อมขาย
                    </span>

                    {imgs.length > 1 && (
                      <span className="absolute bottom-3 right-3 bg-black/75 text-white text-xs px-2.5 py-0.5 rounded-full">
                        {imgs.length} รูป
                      </span>
                    )}
                  </div>

                  {/* รายละเอียดย่อ */}
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-bold text-slate-900 leading-snug">
                          {car.brand} {car.model}
                        </h3>
                        <span className="text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-lg shrink-0">
                          ปี {car.year}
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                        {car.color && <span>สี: {car.color}</span>}
                        {car.notes && <span>• {car.notes}</span>}
                      </div>

                      <div className="pt-1 border-t border-slate-100">
                        <div className="text-xl font-extrabold text-purple-900">
                          {car.price ? `${car.price.toLocaleString()} บาท` : 'สอบถามราคา'}
                        </div>
                        {car.monthly_installment ? (
                          <div className="text-xs text-slate-600 mt-0.5">
                            ผ่อนเริ่มต้น{' '}
                            <span className="font-bold text-emerald-700">
                              {car.monthly_installment.toLocaleString()}
                            </span>{' '}
                            บ./ด.{' '}
                            {car.down_payment === 0
                              ? '(ฟรีดาวน์)'
                              : car.down_payment
                              ? `(ดาวน์ ${car.down_payment.toLocaleString()} บ.)`
                              : ''}{' '}
                            {car.installment_months ? `${car.installment_months} งวด` : ''}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 mt-0.5">
                            ปรึกษาค่างวดกับฝ่ายขายได้
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ปุ่มการกระทำ */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openCarModal(car)}
                        className="border border-purple-700 text-purple-800 hover:bg-purple-50 font-medium text-xs sm:text-sm py-2 px-3 rounded-xl transition cursor-pointer"
                      >
                        ดูรูปและสเปค
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyInquiry(car)}
                        className="bg-purple-700 hover:bg-purple-800 text-white font-medium text-xs sm:text-sm py-2 px-3 rounded-xl transition cursor-pointer"
                      >
                        {copiedId === car.id ? 'คัดลอกข้อความแล้ว!' : 'คัดลอกทักแชต'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* ส่วนท้าย */}
      <footer className="bg-white border-t border-slate-200 py-5 px-4 text-center text-xs text-slate-500">
        {DEALER_INFO.shopName} ({DEALER_INFO.brandName}) • {DEALER_INFO.location} • โทร{' '}
        {DEALER_INFO.phoneDisplay}
      </footer>

      {/* Modal ดูรูปภาพและรายละเอียดเต็ม */}
      {selectedCar && (
        <div
          onClick={() => setSelectedCar(null)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-0.5 rounded-full mb-1">
                  พร้อมขาย
                </span>
                <h3 className="text-xl font-bold text-slate-900">
                  {selectedCar.brand} {selectedCar.model} (ปี {selectedCar.year})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCar(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {modalImages.length > 0 ? (
              <div className="space-y-2">
                <img
                  src={modalImages[activeImageIndex] || modalImages[0]}
                  alt={`${selectedCar.brand} ${selectedCar.model}`}
                  className="w-full h-64 sm:h-80 object-cover rounded-xl border border-slate-200"
                />
                {modalImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {modalImages.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                          activeImageIndex === idx
                            ? 'border-purple-700'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`มุมที่ ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-48 rounded-xl bg-slate-100 flex items-center justify-center text-sm text-slate-400">
                ยังไม่มีรูปภาพเพิ่มเติม
              </div>
            )}

            <div className="bg-purple-50/70 border border-purple-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-xs text-slate-500">ราคาตั้งขาย</div>
                <div className="text-2xl font-extrabold text-purple-900">
                  {selectedCar.price
                    ? `${selectedCar.price.toLocaleString()} บาท`
                    : 'สอบถามราคา'}
                </div>
              </div>
              {selectedCar.monthly_installment && (
                <div className="sm:text-right">
                  <div className="text-xs text-slate-500">ค่างวดโดยประมาณ</div>
                  <div className="text-base font-bold text-emerald-700">
                    {selectedCar.monthly_installment.toLocaleString()} บาท/เดือน
                  </div>
                  <div className="text-xs text-slate-600">
                    {selectedCar.down_payment === 0
                      ? 'ฟรีดาวน์'
                      : selectedCar.down_payment
                      ? `ดาวน์ ${selectedCar.down_payment.toLocaleString()} บาท`
                      : ''}{' '}
                    {selectedCar.installment_months
                      ? `(${selectedCar.installment_months} งวด)`
                      : ''}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500">สีรถ:</span>{' '}
                <span className="font-medium">{selectedCar.color || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500">จุดเด่นย่อ:</span>{' '}
                <span className="font-medium">{selectedCar.notes || '-'}</span>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-600 mb-1">
                รายละเอียดเพิ่มเติม / สเปค / โปรโมชัน
              </div>
              <div className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                {selectedCar.details || 'ติดต่อสอบถามรายละเอียดตัวรถและโปรโมชันเพิ่มเติมได้ครับ'}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleCopyInquiry(selectedCar)}
                className="border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
              >
                {copiedId === selectedCar.id ? 'คัดลอกข้อความแล้ว!' : 'คัดลอกข้อความทักแชต'}
              </button>
              <a
                href={DEALER_INFO.lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2 rounded-xl"
              >
                ทัก LINE สอบถามคันนี้
              </a>
              <a
                href={DEALER_INFO.phoneHref}
                className="bg-purple-700 hover:bg-purple-800 text-white text-sm font-medium px-4 py-2 rounded-xl"
              >
                โทร {DEALER_INFO.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}