'use client';

import { useEffect, useMemo, useState } from 'react';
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

const ADMIN_PASSCODE = 'maturod1978';
const AUTH_STORAGE_KEY = 'maturod_admin_unlocked';

const DEALER_INFO = {
  brandName: 'MATUROD CAR CENTER',
  shopName: 'มธุรส รถมือสอง',
  location: 'ศูนย์รถยนต์ศรีเมืองรัชดา 620 บุคคโล ธนบุรี กทม.',
  phoneDisplay: '082-853-3440',
  phoneHref: 'tel:0828533440',
lineUrl: 'https://line.me/R/ti/p/%40vti8706t',
};

const STATUS_LABEL: Record<CarStatus, { text: string; badge: string }> = {
  available: {
    text: 'พร้อมขาย',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  reserved: {
    text: 'จองแล้ว',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  sold: {
    text: 'ขายแล้ว',
    badge: 'bg-slate-200 text-slate-800 border-slate-300',
  },
};

function getCarImages(car: Car): string[] {
  if (car.image_urls && car.image_urls.length > 0) return car.image_urls;
  if (car.image_url) return [car.image_url];
  return [];
}

export default function CarStockPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [filterStatus, setFilterStatus] = useState<'all' | CarStatus>('all');
  const [searchText, setSearchText] = useState('');
  const [maxMonthly, setMaxMonthly] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(2026);
  const [licensePlate, setLicensePlate] = useState('');
  const [color, setColor] = useState('');
  const [price, setPrice] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [monthlyInstallment, setMonthlyInstallment] = useState('');
  const [installmentMonths, setInstallmentMonths] = useState('84');
  const [status, setStatus] = useState<CarStatus>('available');
  const [notes, setNotes] = useState('');
  const [details, setDetails] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [editBrand, setEditBrand] = useState('');
  const [editModel, setEditModel] = useState('');
  const [editYear, setEditYear] = useState(2026);
  const [editLicensePlate, setEditLicensePlate] = useState('');
  const [editColor, setEditColor] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDownPayment, setEditDownPayment] = useState('');
  const [editMonthlyInstallment, setEditMonthlyInstallment] = useState('');
  const [editInstallmentMonths, setEditInstallmentMonths] = useState('84');
  const [editStatus, setEditStatus] = useState<CarStatus>('available');
  const [editNotes, setEditNotes] = useState('');
  const [editDetails, setEditDetails] = useState('');
  const [editExistingImages, setEditExistingImages] = useState<string[]>([]);
  const [editNewFiles, setEditNewFiles] = useState<File[]>([]);
  const [editNewPreviews, setEditNewPreviews] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  async function fetchCars() {
    setLoading(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('cars')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setErrorMsg(`โหลดข้อมูลสต๊อกรถไม่สำเร็จ: ${error.message}`);
    else setCars((data as Car[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    if (sessionStorage.getItem(AUTH_STORAGE_KEY) === '1') setIsAdmin(true);
    fetchCars();
  }, []);

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (passcodeInput.trim() === ADMIN_PASSCODE) {
      sessionStorage.setItem(AUTH_STORAGE_KEY, '1');
      setIsAdmin(true);
      setAuthError(null);
      setPasscodeInput('');
      setShowLoginModal(false);
    } else {
      setAuthError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    }
  }

  function handleLockAdmin() {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    setIsAdmin(false);
    setEditingCar(null);
  }

  async function uploadFilesToStorage(files: File[]): Promise<string[]> {
    const urls: string[] = [];
    for (const file of files) {
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('car-images')
        .upload(fileName, file, { upsert: false });

      if (uploadError) {
        throw new Error(`อัปโหลดรูปภาพไม่สำเร็จ (${file.name}): ${uploadError.message}`);
      }
      const { data: publicUrlData } = supabase.storage
        .from('car-images')
        .getPublicUrl(fileName);
      urls.push(publicUrlData.publicUrl);
    }
    return urls;
  }

  function handleImagesChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!isAdmin) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setImageFiles((prev) => [...prev, ...files]);
    setImagePreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
  }

  function handleRemovePreview(indexToRemove: number) {
    if (!isAdmin) return;
    setImageFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setImagePreviews((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }

  function openCarModal(car: Car) {
    setSelectedCar(car);
    setActiveImageIndex(0);
  }

  function openEditModal(car: Car) {
    if (!isAdmin) {
      setShowLoginModal(true);
      return;
    }
    setEditingCar(car);
    setEditBrand(car.brand);
    setEditModel(car.model);
    setEditYear(car.year);
    setEditLicensePlate(car.license_plate || '');
    setEditColor(car.color || '');
    setEditPrice(car.price !== null ? String(car.price) : '');
    setEditDownPayment(car.down_payment !== null ? String(car.down_payment) : '');
    setEditMonthlyInstallment(
      car.monthly_installment !== null ? String(car.monthly_installment) : ''
    );
    setEditInstallmentMonths(car.installment_months ? String(car.installment_months) : '84');
    setEditStatus(car.status);
    setEditNotes(car.notes || '');
    setEditDetails(car.details || '');
    setEditExistingImages(getCarImages(car));
    setEditNewFiles([]);
    setEditNewPreviews([]);
  }

  function handleEditImagesChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!isAdmin) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setEditNewFiles((prev) => [...prev, ...files]);
    setEditNewPreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) {
      setShowLoginModal(true);
      return;
    }
    if (!editingCar || !editBrand.trim() || !editModel.trim()) return;

    setSavingEdit(true);
    setErrorMsg(null);
    try {
      const newlyUploaded = await uploadFilesToStorage(editNewFiles);
      const finalImages = [...editExistingImages, ...newlyUploaded];
      const { error } = await supabase
        .from('cars')
        .update({
          brand: editBrand.trim(),
          model: editModel.trim(),
          year: Number(editYear),
          license_plate: editLicensePlate.trim() || null,
          color: editColor.trim() || null,
          price: editPrice !== '' ? Number(editPrice) : null,
          down_payment: editDownPayment !== '' ? Number(editDownPayment) : null,
          monthly_installment:
            editMonthlyInstallment !== '' ? Number(editMonthlyInstallment) : null,
          installment_months: editInstallmentMonths ? Number(editInstallmentMonths) : null,
          status: editStatus,
          notes: editNotes.trim() || null,
          details: editDetails.trim() || null,
          image_url: finalImages[0] || null,
          image_urls: finalImages,
        })
        .eq('id', editingCar.id);

      if (error) setErrorMsg(`แก้ไขข้อมูลรถไม่สำเร็จ: ${error.message}`);
      else {
        setEditingCar(null);
        await fetchCars();
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการอัปโหลดรูป');
    }
    setSavingEdit(false);
  }

  async function handleAddCar(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) {
      setShowLoginModal(true);
      return;
    }
    if (!brand.trim() || !model.trim()) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const uploadedUrls = await uploadFilesToStorage(imageFiles);
      const { error } = await supabase.from('cars').insert([
        {
          brand: brand.trim(),
          model: model.trim(),
          year: Number(year),
          license_plate: licensePlate.trim() || null,
          color: color.trim() || null,
          price: price !== '' ? Number(price) : null,
          down_payment: downPayment !== '' ? Number(downPayment) : null,
          monthly_installment:
            monthlyInstallment !== '' ? Number(monthlyInstallment) : null,
          installment_months: installmentMonths ? Number(installmentMonths) : null,
          status,
          notes: notes.trim() || null,
          details: details.trim() || null,
          image_url: uploadedUrls[0] || null,
          image_urls: uploadedUrls,
        },
      ]);

      if (error) setErrorMsg(`เพิ่มข้อมูลรถไม่สำเร็จ: ${error.message}`);
      else {
        setBrand('');
        setModel('');
        setYear(2026);
        setLicensePlate('');
        setColor('');
        setPrice('');
        setDownPayment('');
        setMonthlyInstallment('');
        setInstallmentMonths('84');
        setStatus('available');
        setNotes('');
        setDetails('');
        setImageFiles([]);
        setImagePreviews([]);
        await fetchCars();
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการอัปโหลดรูป');
    }
    setSubmitting(false);
  }

  async function handleStatusChange(id: string, newStatus: CarStatus) {
    if (!isAdmin) {
      setShowLoginModal(true);
      return;
    }
    const { error } = await supabase.from('cars').update({ status: newStatus }).eq('id', id);
    if (error) setErrorMsg(`อัปเดตสถานะไม่สำเร็จ: ${error.message}`);
    else setCars((prev) => prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c)));
  }

  async function handleDeleteCar(id: string) {
    if (!isAdmin) {
      setShowLoginModal(true);
      return;
    }
    if (!confirm('ยืนยันลบรถคันนี้ออกจากสต๊อก?')) return;
    const { error } = await supabase.from('cars').delete().eq('id', id);
    if (error) setErrorMsg(`ลบข้อมูลไม่สำเร็จ: ${error.message}`);
    else setCars((prev) => prev.filter((c) => c.id !== id));
  }

  function buildInquiryText(car: Car) {
    const priceText = car.price ? `${car.price.toLocaleString()} บาท` : 'สอบถามราคา';
    const monthlyText = car.monthly_installment
      ? `ผ่อนประมาณ ${car.monthly_installment.toLocaleString()} บาท/เดือน`
      : '';
    return `สวัสดีครับ/ค่ะ สนใจรถ ${car.brand} ${car.model} ปี ${car.year} (${priceText}${
      monthlyText ? ` • ${monthlyText}` : ''
    }) จาก $<img src="/logo-maturod.png" alt="มธุรส รถมือสอง" className="w-14 h-14 object-contain" />{DEALER_INFO.shopName} ขอรายละเอียดเพิ่มเติมครับ`;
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

  const counts = useMemo(() => ({
    available: cars.filter((c) => c.status === 'available').length,
    reserved: cars.filter((c) => c.status === 'reserved').length,
    sold: cars.filter((c) => c.status === 'sold').length,
  }), [cars]);

  const filteredCars = useMemo(() => {
    const q = searchText.toLowerCase().trim();
    return cars.filter((car) => {
      const matchStatus = isAdmin
        ? filterStatus === 'all' || car.status === filterStatus
        : car.status === 'available';

      const matchQuery =
        !q ||
        car.brand.toLowerCase().includes(q) ||
        car.model.toLowerCase().includes(q) ||
        (isAdmin && (car.license_plate || '').toLowerCase().includes(q)) ||
        (car.color || '').toLowerCase().includes(q) ||
        (car.notes || '').toLowerCase().includes(q) ||
        (car.details || '').toLowerCase().includes(q);

      const matchInstallment =
        maxMonthly === 'all' ||
        (car.monthly_installment !== null && car.monthly_installment <= Number(maxMonthly));

      return matchStatus && matchQuery && matchInstallment;
    });
  }, [cars, isAdmin, filterStatus, searchText, maxMonthly]);

  const modalImages = selectedCar ? getCarImages(selectedCar) : [];

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl shadow-sm border border-slate-300 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-purple-800">
                {DEALER_INFO.brandName}
              </p>
              {isAdmin ? (
                <span className="text-xs bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full font-semibold">
                  โหมดจัดการสต๊อก (ปลดล็อกแล้ว)
                </span>
              ) : (
                <span className="text-xs bg-purple-100 text-purple-800 border border-purple-300 px-2.5 py-0.5 rounded-full font-semibold">
                  รถพร้อมขายอัปเดตสดใหม่
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-950">
              {DEALER_INFO.shopName}
            </h1>
            <p className="text-sm text-slate-700 font-medium">
              {DEALER_INFO.location} • โทร {DEALER_INFO.phoneDisplay}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <div className="grid grid-cols-3 gap-2 text-center mr-1">
                <div className="bg-emerald-50 border border-emerald-300 rounded-xl px-3 py-1.5">
                  <div className="text-[11px] text-emerald-800 font-semibold">พร้อมขาย</div>
                  <div className="text-lg font-extrabold text-emerald-900">{counts.available}</div>
                </div>
                <div className="bg-amber-50 border border-amber-300 rounded-xl px-3 py-1.5">
                  <div className="text-[11px] text-amber-800 font-semibold">จองแล้ว</div>
                  <div className="text-lg font-extrabold text-amber-900">{counts.reserved}</div>
                </div>
                <div className="bg-slate-100 border border-slate-300 rounded-xl px-3 py-1.5">
                  <div className="text-[11px] text-slate-700 font-semibold">ขายแล้ว</div>
                  <div className="text-lg font-extrabold text-slate-900">{counts.sold}</div>
                </div>
              </div>
            )}
            <a href={DEALER_INFO.phoneHref} className="bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition">
              โทร {DEALER_INFO.phoneDisplay}
            </a>
            <a href={DEALER_INFO.lineUrl} target="_blank" rel="noopener noreferrer" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition">
              ทัก LINE
            </a>
            {isAdmin ? (
              <button type="button" onClick={handleLockAdmin} className="border border-slate-400 bg-white hover:bg-slate-100 text-slate-900 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer">
                ล็อกสิทธิ์แก้ไข
              </button>
            ) : (
              <button type="button" onClick={() => { setAuthError(null); setShowLoginModal(true); }} className="bg-purple-800 hover:bg-purple-900 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer">
                ปลดล็อกจัดการสต๊อก
              </button>
            )}
          </div>
        </header>

        {errorMsg && (
          <div className="bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-xl text-sm font-medium">
            {errorMsg}
          </div>
        )}
        {isAdmin && (
          <section className="bg-white rounded-2xl shadow-sm border border-purple-300 p-6">
            <h2 className="text-lg font-bold text-slate-950 mb-4">+ เพิ่มรถเข้าสต๊อกใหม่</h2>
            <form onSubmit={handleAddCar} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">ยี่ห้อ *</label>
                  <input type="text" required placeholder="เช่น Toyota, Honda" value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">รุ่น / รุ่นย่อย *</label>
                  <input type="text" required placeholder="เช่น Yaris Ativ 1.2 Sport" value={model} onChange={(e) => setModel(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">ปีรถ (ค.ศ.) *</label>
                  <input type="number" required min={1980} max={2035} value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">เลขทะเบียน (เห็นเฉพาะแอดมิน)</label>
                  <input type="text" placeholder="เช่น 1กข 1234 กทม" value={licensePlate} onChange={(e) => setLicensePlate(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">สีรถ</label>
                  <input type="text" placeholder="เช่น ขาว, เทา, ดำ" value={color} onChange={(e) => setColor(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">ราคาตั้งขาย (บาท)</label>
                  <input type="number" min={0} placeholder="เช่น 459000" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">เงินดาวน์เริ่มต้น (บาท)</label>
                  <input type="number" min={0} placeholder="0 = ฟรีดาวน์" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">ค่างวด/เดือน (บาท)</label>
                  <input type="number" min={0} placeholder="เช่น 6500" value={monthlyInstallment} onChange={(e) => setMonthlyInstallment(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">จำนวนงวด</label>
                  <select value={installmentMonths} onChange={(e) => setInstallmentMonths(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm">
                    <option value="48">48 งวด (4 ปี)</option>
                    <option value="60">60 งวด (5 ปี)</option>
                    <option value="72">72 งวด (6 ปี)</option>
                    <option value="84">84 งวด (7 ปี)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">สถานะ</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value as CarStatus)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm">
                    <option value="available">พร้อมขาย</option>
                    <option value="reserved">จองแล้ว</option>
                    <option value="sold">ขายแล้ว</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">หมายเหตุย่อ</label>
                  <input type="text" placeholder="เช่น มือเดียว, ไมล์น้อย" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">รูปภาพรถ (เลือกได้หลายรูป)</label>
                  <input type="file" accept="image/*" multiple onChange={handleImagesChange} className="w-full rounded-xl border border-slate-400 bg-white text-slate-900 px-3 py-1.5 text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">รายละเอียดเพิ่มเติม</label>
                <textarea rows={3} placeholder="สเปค เลขไมล์ ประวัติเข้าศูนย์ ของแถม/โปรโมชัน..." value={details} onChange={(e) => setDetails(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" />
              </div>

              {imagePreviews.length > 0 && (
                <div className="border border-slate-300 rounded-xl p-3 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">รูปภาพที่เลือก ({imagePreviews.length} รูป)</span>
                    <button type="button" onClick={() => { setImageFiles([]); setImagePreviews([]); }} className="text-xs text-red-700 font-semibold hover:underline cursor-pointer">
                      ล้างรูปทั้งหมด
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2">
                    {imagePreviews.map((src, idx) => (
                      <div key={idx} className="relative rounded-lg overflow-hidden border border-slate-300 bg-white">
                        <img src={src} alt={`รูปรถ ${idx + 1}`} className="w-full h-20 object-cover" />
                        {idx === 0 && <span className="absolute bottom-1 left-1 bg-purple-800 text-white text-[10px] px-1.5 py-0.5 rounded font-semibold">รูปปก</span>}
                        <button type="button" onClick={() => handleRemovePreview(idx)} className="absolute top-1 right-1 bg-black/75 hover:bg-red-700 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center cursor-pointer">✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button type="submit" disabled={submitting} className="bg-purple-800 hover:bg-purple-900 disabled:bg-purple-400 text-white font-semibold text-sm px-6 py-2.5 rounded-xl transition cursor-pointer">
                  {submitting ? `กำลังอัปโหลด ${imageFiles.length} รูป และบันทึก...` : 'บันทึกรถเข้าสต๊อก'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="bg-white rounded-2xl shadow-sm border border-slate-300 p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-950">
            {isAdmin ? 'รายการรถในสต๊อก' : 'รถพร้อมขาย'} ({filteredCars.length} คัน)
          </h2>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input type="text" placeholder="ค้นหายี่ห้อ รุ่น สี หรือรายละเอียด..." value={searchText} onChange={(e) => setSearchText(e.target.value)} className="rounded-xl border border-slate-400 bg-white text-slate-950 px-3.5 py-2 text-sm" />
            <select value={maxMonthly} onChange={(e) => setMaxMonthly(e.target.value)} className="rounded-xl border border-slate-400 bg-white text-slate-950 px-3.5 py-2 text-sm">
              <option value="all">ค่างวดทั้งหมด</option>
              <option value="5000">ผ่อนไม่เกิน 5,000 บ./ด.</option>
              <option value="7000">ผ่อนไม่เกิน 7,000 บ./ด.</option>
              <option value="10000">ผ่อนไม่เกิน 10,000 บ./ด.</option>
              <option value="15000">ผ่อนไม่เกิน 15,000 บ./ด.</option>
            </select>
            {isAdmin && (
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as 'all' | CarStatus)} className="rounded-xl border border-slate-400 bg-white text-slate-950 px-3.5 py-2 text-sm">
                <option value="all">ทุกสถานะ</option>
                <option value="available">พร้อมขาย</option>
                <option value="reserved">จองแล้ว</option>
                <option value="sold">ขายแล้ว</option>
              </select>
            )}
          </div>
        </section>

        {loading ? (
          <div className="text-center py-12 text-slate-700 font-medium text-sm">กำลังโหลดข้อมูลรถ...</div>
        ) : filteredCars.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-300 text-center py-12 text-slate-700 font-medium text-sm">ยังไม่มีรายการรถที่ตรงกับเงื่อนไข</div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCars.map((car) => {
              const imgs = getCarImages(car);
              return (
                <article key={car.id} className="bg-white rounded-2xl shadow-sm border border-slate-300 overflow-hidden flex flex-col hover:shadow-md transition">
                  <div onClick={() => openCarModal(car)} className="relative h-52 bg-slate-200 cursor-pointer overflow-hidden group">
                    {imgs.length > 0 ? (
                      <img src={imgs[0]} alt={`${car.brand} ${car.model}`} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-slate-600">รออัปโหลดรูปภาพ</div>
                    )}
                    <span className={`absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full border ${STATUS_LABEL[car.status].badge}`}>
                      {STATUS_LABEL[car.status].text}
                    </span>
                    {imgs.length > 1 && (
                      <span className="absolute bottom-3 right-3 bg-black/80 text-white text-xs font-semibold px-2.5 py-0.5 rounded-full">{imgs.length} รูป</span>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-extrabold text-slate-950">{car.brand} {car.model}</h3>
                        <span className="text-xs font-bold bg-purple-100 text-purple-900 border border-purple-300 px-2 py-0.5 rounded-lg shrink-0">ปี {car.year}</span>
                      </div>
                      <div className="text-xs text-slate-700 font-medium flex flex-wrap gap-x-3 gap-y-1">
                        {car.color && <span>สี: {car.color}</span>}
                        {car.notes && <span>• {car.notes}</span>}
                        {isAdmin && car.license_plate && <span>• ทะเบียน: {car.license_plate}</span>}
                      </div>
                      <div className="pt-1.5 border-t border-slate-200">
                        <div className="text-xl font-extrabold text-purple-950">{car.price ? `${car.price.toLocaleString()} บาท` : 'สอบถามราคา'}</div>
                        {car.monthly_installment && (
                          <div className="text-xs text-slate-800 font-medium mt-0.5">
                            ผ่อนเริ่มต้น <span className="font-bold text-emerald-700">{car.monthly_installment.toLocaleString()}</span> บ./ด.{' '}
                            {car.down_payment === 0 ? '(ฟรีดาวน์)' : car.down_payment ? `(ดาวน์ ${car.down_payment.toLocaleString()} บ.)` : ''}{' '}
                            {car.installment_months ? `${car.installment_months} งวด` : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => openCarModal(car)} className="border border-purple-800 text-purple-900 hover:bg-purple-50 font-semibold text-xs sm:text-sm py-2 px-3 rounded-xl cursor-pointer">
                          ดูรูปและสเปค
                        </button>
                        <button type="button" onClick={() => handleCopyInquiry(car)} className="bg-purple-800 hover:bg-purple-900 text-white font-semibold text-xs sm:text-sm py-2 px-3 rounded-xl cursor-pointer">
                          {copiedId === car.id ? 'คัดลอกแล้ว!' : 'คัดลอกทักแชต'}
                        </button>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-200">
                          <select value={car.status} onChange={(e) => handleStatusChange(car.id, e.target.value as CarStatus)} className="rounded-lg border border-slate-400 px-2 py-1 text-xs font-semibold bg-white text-slate-900">
                            <option value="available">พร้อมขาย</option>
                            <option value="reserved">จองแล้ว</option>
                            <option value="sold">ขายแล้ว</option>
                          </select>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => openEditModal(car)} className="text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 px-2.5 py-1 rounded-lg cursor-pointer">แก้ไข</button>
                            <button type="button" onClick={() => handleDeleteCar(car.id)} className="text-xs font-semibold bg-red-100 hover:bg-red-200 text-red-800 border border-red-300 px-2.5 py-1 rounded-lg cursor-pointer">ลบ</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {showLoginModal && !isAdmin && (
        <div onClick={() => setShowLoginModal(false)} className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 border border-slate-300">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-purple-800">{DEALER_INFO.brandName}</p>
              <h3 className="text-lg font-extrabold text-slate-950 mt-1">ใส่รหัสผ่านเพื่อปลดล็อกจัดการสต๊อก</h3>
              <p className="text-xs text-slate-600 mt-1">การเพิ่ม แก้ไข หรือลบข้อมูลทำได้เฉพาะผู้ที่กรอกรหัสผ่านถูกต้อง</p>
            </div>
            <form onSubmit={handleUnlock} className="space-y-3">
              <input type="password" required placeholder="กรอกรหัสผ่าน..." value={passcodeInput} onChange={(e) => setPasscodeInput(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3.5 py-2.5 text-sm" />
              {authError && <p className="text-xs text-red-700 font-bold">{authError}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowLoginModal(false)} className="border border-slate-400 text-slate-800 font-semibold text-sm px-4 py-2 rounded-xl cursor-pointer">ยกเลิก</button>
                <button type="submit" className="bg-purple-800 hover:bg-purple-900 text-white font-semibold text-sm px-4 py-2 rounded-xl cursor-pointer">ปลดล็อก</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCar && (
        <div onClick={() => setSelectedCar(null)} className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl border border-slate-300">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border mb-1 ${STATUS_LABEL[selectedCar.status].badge}`}>{STATUS_LABEL[selectedCar.status].text}</span>
                <h3 className="text-xl font-extrabold text-slate-950">{selectedCar.brand} {selectedCar.model} ({selectedCar.year})</h3>
              </div>
              <button type="button" onClick={() => setSelectedCar(null)} className="text-slate-600 hover:text-slate-950 text-lg font-bold px-2 cursor-pointer">✕</button>
            </div>
            {modalImages.length > 0 ? (
              <div className="space-y-2">
                <img src={modalImages[activeImageIndex] || modalImages[0]} alt={`${selectedCar.brand} ${selectedCar.model}`} className="w-full h-64 sm:h-72 object-cover rounded-xl border border-slate-300" />
                {modalImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {modalImages.map((imgUrl, idx) => (
                      <button key={idx} type="button" onClick={() => setActiveImageIndex(idx)} className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${activeImageIndex === idx ? 'border-purple-800' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                        <img src={imgUrl} alt={`มุมที่ ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-44 rounded-xl bg-slate-100 flex items-center justify-center text-sm text-slate-500">ไม่มีรูปภาพ</div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm bg-slate-50 p-4 rounded-xl border border-slate-300">
              {isAdmin && (
                <div><span className="text-slate-600 block text-xs font-semibold">ทะเบียน</span><span className="font-bold text-slate-950">{selectedCar.license_plate || '-'}</span></div>
              )}
              <div><span className="text-slate-600 block text-xs font-semibold">สีรถ</span><span className="font-bold text-slate-950">{selectedCar.color || '-'}</span></div>
              <div><span className="text-slate-600 block text-xs font-semibold">ราคาตั้งขาย</span><span className="font-extrabold text-purple-950">{selectedCar.price ? `${selectedCar.price.toLocaleString()} บาท` : '-'}</span></div>
              <div><span className="text-slate-600 block text-xs font-semibold">เงินดาวน์เริ่มต้น</span><span className="font-bold text-slate-950">{selectedCar.down_payment === 0 ? 'ฟรีดาวน์' : selectedCar.down_payment ? `${selectedCar.down_payment.toLocaleString()} บาท` : '-'}</span></div>
              <div><span className="text-slate-600 block text-xs font-semibold">ค่างวดต่อเดือน</span><span className="font-bold text-emerald-700">{selectedCar.monthly_installment ? `${selectedCar.monthly_installment.toLocaleString()} บาท/ด.` : '-'}</span></div>
              <div><span className="text-slate-600 block text-xs font-semibold">จำนวนงวด</span><span className="font-bold text-slate-950">{selectedCar.installment_months ? `${selectedCar.installment_months} งวด` : '-'}</span></div>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800 mb-1">รายละเอียดเพิ่มเติม</div>
              <div className="text-sm text-slate-800 whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-300">{selectedCar.details || 'ไม่มีรายละเอียดเพิ่มเติม'}</div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={() => handleCopyInquiry(selectedCar)} className="border border-slate-400 hover:bg-slate-100 text-slate-900 text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer">{copiedId === selectedCar.id ? 'คัดลอกแล้ว!' : 'คัดลอกข้อความทักแชต'}</button>
              {isAdmin && (
                <button type="button" onClick={() => { const target = selectedCar; setSelectedCar(null); openEditModal(target); }} className="bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer">แก้ไขข้อมูลรถคันนี้</button>
              )}
              <button type="button" onClick={() => setSelectedCar(null)} className="bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer">ปิดหน้าต่าง</button>
            </div>
          </div>
        </div>
      )}

      {isAdmin && editingCar && (
        <div onClick={() => setEditingCar(null)} className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl border border-slate-300">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-950">แก้ไขข้อมูลรถ: {editingCar.brand} {editingCar.model} ({editingCar.year})</h3>
              <button type="button" onClick={() => setEditingCar(null)} className="text-slate-600 hover:text-slate-950 text-lg font-bold px-2 cursor-pointer">✕</button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><label className="block text-xs font-bold text-slate-800 mb-1">ยี่ห้อ *</label><input type="text" required value={editBrand} onChange={(e) => setEditBrand(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-800 mb-1">รุ่น / รุ่นย่อย *</label><input type="text" required value={editModel} onChange={(e) => setEditModel(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-800 mb-1">ปีรถ *</label><input type="number" required value={editYear} onChange={(e) => setEditYear(Number(e.target.value))} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><label className="block text-xs font-bold text-slate-800 mb-1">เลขทะเบียน</label><input type="text" value={editLicensePlate} onChange={(e) => setEditLicensePlate(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-800 mb-1">สีรถ</label><input type="text" value={editColor} onChange={(e) => setEditColor(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-800 mb-1">สถานะ</label><select value={editStatus} onChange={(e) => setEditStatus(e.target.value as CarStatus)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm"><option value="available">พร้อมขาย</option><option value="reserved">จองแล้ว</option><option value="sold">ขายแล้ว</option></select></div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div><label className="block text-xs font-bold text-slate-800 mb-1">ราคาตั้งขาย</label><input type="number" min={0} value={editPrice} onChange={(e) => setEditPrice(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-800 mb-1">เงินดาวน์</label><input type="number" min={0} value={editDownPayment} onChange={(e) => setEditDownPayment(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-800 mb-1">ค่างวด/เดือน</label><input type="number" min={0} value={editMonthlyInstallment} onChange={(e) => setEditMonthlyInstallment(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-bold text-slate-800 mb-1">จำนวนงวด</label><select value={editInstallmentMonths} onChange={(e) => setEditInstallmentMonths(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm"><option value="48">48 งวด</option><option value="60">60 งวด</option><option value="72">72 งวด</option><option value="84">84 งวด</option></select></div>
              </div>
              <div><label className="block text-xs font-bold text-slate-800 mb-1">หมายเหตุย่อ</label><input type="text" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-bold text-slate-800 mb-1">รายละเอียดเพิ่มเติม</label><textarea rows={3} value={editDetails} onChange={(e) => setEditDetails(e.target.value)} className="w-full rounded-xl border border-slate-400 bg-white text-slate-950 px-3 py-2 text-sm" /></div>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-800">รูปภาพที่มีอยู่ ({editExistingImages.length} รูป)</label>
                {editExistingImages.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {editExistingImages.map((url, idx) => (
                      <div key={url + idx} className="relative rounded-lg overflow-hidden border border-slate-300">
                        <img src={url} alt={`รูปเดิม ${idx + 1}`} className="w-full h-16 object-cover" />
                        <button type="button" onClick={() => setEditExistingImages((prev) => prev.filter((_, i) => i !== idx))} className="absolute top-1 right-1 bg-black/75 hover:bg-red-700 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center cursor-pointer">✕</button>
                      </div>
                    ))}
                  </div>
                )}
                <input type="file" accept="image/*" multiple onChange={handleEditImagesChange} className="w-full rounded-xl border border-slate-400 bg-white text-slate-900 px-3 py-1.5 text-sm" />
                {editNewPreviews.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                    {editNewPreviews.map((src, idx) => (
                      <div key={idx} className="relative rounded-lg overflow-hidden border border-purple-400">
                        <img src={src} alt={`รูปใหม่ ${idx + 1}`} className="w-full h-16 object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingCar(null)} className="border border-slate-400 text-slate-800 text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer">ยกเลิก</button>
                <button type="submit" disabled={savingEdit} className="bg-purple-800 hover:bg-purple-900 disabled:bg-purple-400 text-white text-sm font-semibold px-5 py-2 rounded-xl cursor-pointer">{savingEdit ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}