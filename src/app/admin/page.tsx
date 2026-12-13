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

// รหัสผ่านสำหรับเข้าหน้าหลังบ้าน (แก้เป็นรหัสที่ต้องการได้เลยครับ)
const ADMIN_PASSCODE = 'maturod2026';
const AUTH_STORAGE_KEY = 'maturod_admin_unlocked';

const STATUS_LABEL: Record<CarStatus, { text: string; badge: string }> = {
  available: {
    text: 'พร้อมขาย',
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  },
  reserved: {
    text: 'จองแล้ว',
    badge: 'bg-amber-100 text-amber-700 border-amber-200',
  },
  sold: {
    text: 'ขายแล้ว',
    badge: 'bg-slate-200 text-slate-700 border-slate-300',
  },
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

export default function AdminStockPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ตัวกรอง
  const [filterStatus, setFilterStatus] = useState<'all' | CarStatus>('all');
  const [searchText, setSearchText] = useState('');

  // ฟอร์มเพิ่มรถเข้าสต๊อก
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

  // Modal ดูรายละเอียดเพิ่มเติม + แกลเลอรีรูป
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Modal แก้ไขข้อมูลรถ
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

    if (error) {
      setErrorMsg(`โหลดข้อมูลสต๊อกรถไม่สำเร็จ: ${error.message}`);
    } else {
      setCars((data as Car[]) || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    const saved = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (saved === '1') {
      setUnlocked(true);
    }
    setAuthChecked(true);
  }, []);

  useEffect(() => {
    if (unlocked) {
      fetchCars();
    }
  }, [unlocked]);

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (passcodeInput.trim() === ADMIN_PASSCODE) {
      sessionStorage.setItem(AUTH_STORAGE_KEY, '1');
      setUnlocked(true);
      setAuthError(null);
      setPasscodeInput('');
    } else {
      setAuthError('รหัสผ่านหลังบ้านไม่ถูกต้องครับ');
    }
  }

  function handleLock() {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    setUnlocked(false);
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
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setImageFiles((prev) => [...prev, ...files]);
    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews((prev) => [...prev, ...newPreviews]);
  }

  function handleRemovePreview(indexToRemove: number) {
    setImageFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setImagePreviews((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }

  function openCarModal(car: Car) {
    setSelectedCar(car);
    setActiveImageIndex(0);
  }

  function openEditModal(car: Car) {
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
    setEditInstallmentMonths(
      car.installment_months ? String(car.installment_months) : '84'
    );
    setEditStatus(car.status);
    setEditNotes(car.notes || '');
    setEditDetails(car.details || '');
    setEditExistingImages(getCarImages(car));
    setEditNewFiles([]);
    setEditNewPreviews([]);
  }

  function handleEditImagesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setEditNewFiles((prev) => [...prev, ...files]);
    const previews = files.map((file) => URL.createObjectURL(file));
    setEditNewPreviews((prev) => [...prev, ...previews]);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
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
          installment_months: editInstallmentMonths
            ? Number(editInstallmentMonths)
            : null,
          status: editStatus,
          notes: editNotes.trim() || null,
          details: editDetails.trim() || null,
          image_url: finalImages[0] || null,
          image_urls: finalImages,
        })
        .eq('id', editingCar.id);

      if (error) {
        setErrorMsg(`แก้ไขข้อมูลรถไม่สำเร็จ: ${error.message}`);
      } else {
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

      if (error) {
        setErrorMsg(`เพิ่มข้อมูลรถไม่สำเร็จ: ${error.message}`);
      } else {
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
    const { error } = await supabase
      .from('cars')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) {
      setErrorMsg(`อัปเดตสถานะไม่สำเร็จ: ${error.message}`);
    } else {
      setCars((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
      );
    }
  }

  async function handleDeleteCar(id: string) {
    if (!confirm('ยืนยันลบรถคันนี้ออกจากสต๊อก?')) return;
    const { error } = await supabase.from('cars').delete().eq('id', id);

    if (error) {
      setErrorMsg(`ลบข้อมูลไม่สำเร็จ: ${error.message}`);
    } else {
      setCars((prev) => prev.filter((c) => c.id !== id));
    }
  }

  const counts = useMemo(() => {
    return {
      available: cars.filter((c) => c.status === 'available').length,
      reserved: cars.filter((c) => c.status === 'reserved').length,
      sold: cars.filter((c) => c.status === 'sold').length,
    };
  }, [cars]);

  const filteredCars = useMemo(() => {
    return cars.filter((car) => {
      const matchStatus = filterStatus === 'all' || car.status === filterStatus;
      const q = searchText.toLowerCase().trim();
      const matchQuery =
        !q ||
        car.brand.toLowerCase().includes(q) ||
        car.model.toLowerCase().includes(q) ||
        (car.license_plate || '').toLowerCase().includes(q) ||
        (car.color || '').toLowerCase().includes(q) ||
        (car.details || '').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [cars, filterStatus, searchText]);

  const modalImages = selectedCar ? getCarImages(selectedCar) : [];

  if (!authChecked) {
    return null;
  }

  if (!unlocked) {
    return (
      <main className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-700">
              MATUROD CAR CENTER
            </p>
            <h1 className="text-xl font-bold text-slate-900 mt-1">
              เข้าสู่ระบบหลังบ้าน
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              กรอกรหัสผ่านสำหรับเจ้าหน้าที่เพื่อจัดการสต๊อกรถ
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3">
            <input
              type="password"
              required
              placeholder="กรอกรหัสผ่านหลังบ้าน..."
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
            />
            {authError && (
              <p className="text-xs text-red-600 font-medium">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full bg-purple-700 hover:bg-purple-800 text-white font-medium text-sm py-2.5 rounded-xl transition cursor-pointer"
            >
              ปลดล็อกหน้าหลังบ้าน
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center">
            <Link
              href="/"
              className="text-xs text-purple-700 hover:underline font-medium"
            >
              ← กลับไปหน้าหลักสำหรับลูกค้า
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ส่วนหัว */}
        <header className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-700">
                MATUROD CAR CENTER • ADMIN
              </p>
              <Link
                href="/"
                className="text-xs bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100 px-2.5 py-0.5 rounded-full font-medium"
              >
                ดูหน้าหลักลูกค้า ↗
              </Link>
              <button
                type="button"
                onClick={handleLock}
                className="text-xs text-slate-500 hover:text-red-600 underline cursor-pointer"
              >
                ล็อกหน้าจอ
              </button>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
              ระบบจัดการสต๊อกรถ มธุรส รถมือสอง (หลังบ้าน)
            </h1>
            <p className="text-sm text-slate-500">
              เพิ่มรถเข้าสต๊อก รูปภาพหลายมุม ค่างวด รายละเอียด แก้ไข และอัปเดตสถานะการขายแบบเรียลไทม์
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
              <div className="text-xs text-emerald-700 font-medium">พร้อมขาย</div>
              <div className="text-xl font-bold text-emerald-800">{counts.available}</div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              <div className="text-xs text-amber-700 font-medium">จองแล้ว</div>
              <div className="text-xl font-bold text-amber-800">{counts.reserved}</div>
            </div>
            <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5">
              <div className="text-xs text-slate-600 font-medium">ขายแล้ว</div>
              <div className="text-xl font-bold text-slate-800">{counts.sold}</div>
            </div>
          </div>
        </header>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {errorMsg}
          </div>
        )}

        {/* ฟอร์มเพิ่มรถเข้าสต๊อก */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            + เพิ่มรถเข้าสต๊อกใหม่
          </h2>
          <form onSubmit={handleAddCar} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ยี่ห้อ *
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น Toyota, Honda"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  รุ่น / รุ่นย่อย *
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น Yaris Ativ 1.2 Sport"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ปีรถ (ค.ศ.) *
                </label>
                <input
                  type="number"
                  required
                  min={1980}
                  max={2035}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  เลขทะเบียน
                </label>
                <input
                  type="text"
                  placeholder="เช่น 1กข 1234 กทม"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  สีรถ
                </label>
                <input
                  type="text"
                  placeholder="เช่น ขาว, เทา, ดำ"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ราคาตั้งขาย (บาท)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="เช่น 459000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  เงินดาวน์เริ่มต้น (บาท)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="0 = ฟรีดาวน์"
                  value={downPayment}
                  onChange={(e) => setDownPayment(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ค่างวด/เดือน (บาท)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="เช่น 6500"
                  value={monthlyInstallment}
                  onChange={(e) => setMonthlyInstallment(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  จำนวนงวด (เดือน)
                </label>
                <select
                  value={installmentMonths}
                  onChange={(e) => setInstallmentMonths(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
                >
                  <option value="48">48 งวด (4 ปี)</option>
                  <option value="60">60 งวด (5 ปี)</option>
                  <option value="72">72 งวด (6 ปี)</option>
                  <option value="84">84 งวด (7 ปี)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  สถานะ
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CarStatus)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
                >
                  <option value="available">พร้อมขาย</option>
                  <option value="reserved">จองแล้ว</option>
                  <option value="sold">ขายแล้ว</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  หมายเหตุย่อ (หน้าตาราง)
                </label>
                <input
                  type="text"
                  placeholder="เช่น มือเดียว, ไมล์น้อย 45,000 กม."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  รูปภาพรถ (เลือกได้หลายรูปพร้อมกัน — รูปแรกเป็นรูปปก)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagesChange}
                  className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-purple-50 file:px-3 file:py-1 file:text-xs file:font-medium file:text-purple-700 hover:file:bg-purple-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                รายละเอียดเพิ่มเติม (สเปค, เลขไมล์, ประวัติเข้าศูนย์, ของแถม/โปรโมชัน)
              </label>
              <textarea
                rows={3}
                placeholder="เช่น รถบ้านมือเดียวป้ายแดง เลขไมล์ 52,000 กม. เช็กศูนย์ตลอด บุ๊คเซอร์วิสครบ ฟรีค่าจัด-ค่าโอน..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>

            {imagePreviews.length > 0 && (
              <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">
                    รูปภาพที่เลือก ({imagePreviews.length} รูป) — รูปที่ 1 จะแสดงเป็นรูปหลักในตาราง
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setImageFiles([]);
                      setImagePreviews([]);
                    }}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    ล้างรูปทั้งหมด
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2">
                  {imagePreviews.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-lg overflow-hidden border border-slate-300 bg-white"
                    >
                      <img
                        src={src}
                        alt={`รูปรถ ${idx + 1}`}
                        className="w-full h-20 object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 bg-purple-700 text-white text-[10px] px-1.5 py-0.5 rounded">
                          รูปปก
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemovePreview(idx)}
                        title="ลบรูปนี้"
                        className="absolute top-1 right-1 bg-black/70 hover:bg-red-600 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="bg-purple-700 hover:bg-purple-800 disabled:bg-purple-400 text-white font-medium text-sm px-6 py-2.5 rounded-xl transition cursor-pointer"
              >
                {submitting
                  ? `กำลังอัปโหลด ${imageFiles.length} รูป และบันทึก...`
                  : 'บันทึกรถเข้าสต๊อก'}
              </button>
            </div>
          </form>
        </section>

        {/* รายการสต๊อกรถ */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">
              รายการรถในสต๊อก ({filteredCars.length} คัน)
            </h2>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="ค้นหายี่ห้อ รุ่น ทะเบียน สี รายละเอียด..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'all' | CarStatus)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
              >
                <option value="all">ทุกสถานะ</option>
                <option value="available">พร้อมขาย</option>
                <option value="reserved">จองแล้ว</option>
                <option value="sold">ขายแล้ว</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              กำลังโหลดข้อมูลสต๊อกรถ...
            </div>
          ) : filteredCars.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              ยังไม่มีรายการรถที่ตรงกับเงื่อนไข
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-3 px-3">รูป</th>
                    <th className="py-3 px-3">รถ / ปี</th>
                    <th className="py-3 px-3">ทะเบียน</th>
                    <th className="py-3 px-3">สี</th>
                    <th className="py-3 px-3">ราคาขาย</th>
                    <th className="py-3 px-3">ดาวน์ / ค่างวด</th>
                    <th className="py-3 px-3">สถานะ</th>
                    <th className="py-3 px-3">รายละเอียด</th>
                    <th className="py-3 px-3 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCars.map((car) => {
                    const imgs = getCarImages(car);
                    return (
                      <tr key={car.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3">
                          {imgs.length > 0 ? (
                            <div
                              onClick={() => openCarModal(car)}
                              className="relative w-16 h-12 cursor-pointer group"
                            >
                              <img
                                src={imgs[0]}
                                alt={`${car.brand} ${car.model}`}
                                className="w-16 h-12 object-cover rounded-lg border border-slate-200 group-hover:opacity-85"
                              />
                              {imgs.length > 1 && (
                                <span className="absolute bottom-0.5 right-0.5 bg-black/75 text-white text-[10px] px-1.5 rounded">
                                  +{imgs.length - 1}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="w-16 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                              ไม่มีรูป
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900">
                          <div>
                            {car.brand} {car.model}{' '}
                            <span className="text-slate-500 font-normal">({car.year})</span>
                          </div>
                          {car.notes && (
                            <div className="text-xs text-slate-500 font-normal mt-0.5">
                              {car.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          {car.license_plate || '-'}
                        </td>
                        <td className="py-3 px-3 text-slate-700">{car.color || '-'}</td>
                        <td className="py-3 px-3 font-medium text-slate-900">
                          {car.price ? `${car.price.toLocaleString()} บ.` : '-'}
                        </td>
                        <td className="py-3 px-3 text-xs">
                          {car.monthly_installment ? (
                            <div>
                              <div className="font-semibold text-purple-700">
                                ผ่อน {car.monthly_installment.toLocaleString()} บ./ด.
                              </div>
                              <div className="text-slate-500">
                                {car.down_payment === 0
                                  ? 'ฟรีดาวน์'
                                  : car.down_payment
                                  ? `ดาวน์ ${car.down_payment.toLocaleString()} บ.`
                                  : 'ดาวน์ -'}{' '}
                                {car.installment_months ? `(${car.installment_months} งวด)` : ''}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              STATUS_LABEL[car.status].badge
                            }`}
                          >
                            {STATUS_LABEL[car.status].text}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => openCarModal(car)}
                            className="text-xs text-purple-700 hover:underline font-medium cursor-pointer"
                          >
                            ดูรายละเอียด{imgs.length > 0 ? ` (${imgs.length} รูป)` : ''}
                          </button>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <select
                              value={car.status}
                              onChange={(e) =>
                                handleStatusChange(car.id, e.target.value as CarStatus)
                              }
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
                            >
                              <option value="available">พร้อมขาย</option>
                              <option value="reserved">จองแล้ว</option>
                              <option value="sold">ขายแล้ว</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => openEditModal(car)}
                              className="text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-lg transition cursor-pointer"
                            >
                              แก้ไข
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteCar(car.id)}
                              className="text-xs bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-2.5 py-1 rounded-lg transition cursor-pointer"
                            >
                              ลบ
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Modal ดูรายละเอียดและแกลเลอรีรูป */}
      {selectedCar && (
        <div
          onClick={() => setSelectedCar(null)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border mb-1 ${
                    STATUS_LABEL[selectedCar.status].badge
                  }`}
                >
                  {STATUS_LABEL[selectedCar.status].text}
                </span>
                <h3 className="text-xl font-bold text-slate-900">
                  {selectedCar.brand} {selectedCar.model} ({selectedCar.year})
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
                  className="w-full h-64 sm:h-72 object-cover rounded-xl border border-slate-200"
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
              <div className="h-44 rounded-xl bg-slate-100 flex items-center justify-center text-sm text-slate-400">
                ไม่มีรูปภาพ
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block text-xs">ทะเบียน</span>
                <span className="font-medium">{selectedCar.license_plate || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs">สีรถ</span>
                <span className="font-medium">{selectedCar.color || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs">ราคาตั้งขาย</span>
                <span className="font-semibold text-slate-900">
                  {selectedCar.price ? `${selectedCar.price.toLocaleString()} บาท` : '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs">เงินดาวน์เริ่มต้น</span>
                <span className="font-medium">
                  {selectedCar.down_payment === 0
                    ? 'ฟรีดาวน์'
                    : selectedCar.down_payment
                    ? `${selectedCar.down_payment.toLocaleString()} บาท`
                    : '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs">ค่างวดต่อเดือน</span>
                <span className="font-semibold text-purple-700">
                  {selectedCar.monthly_installment
                    ? `${selectedCar.monthly_installment.toLocaleString()} บาท/ด.`
                    : '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-xs">จำนวนงวด</span>
                <span className="font-medium">
                  {selectedCar.installment_months
                    ? `${selectedCar.installment_months} งวด`
                    : '-'}
                </span>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-600 mb-1">
                รายละเอียดเพิ่มเติม
              </div>
              <div className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-200">
                {selectedCar.details || 'ไม่มีรายละเอียดเพิ่มเติม'}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedCar;
                  setSelectedCar(null);
                  openEditModal(target);
                }}
                className="bg-amber-100 hover:bg-amber-200 text-amber-900 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
              >
                แก้ไขข้อมูลรถคันนี้
              </button>
              <button
                type="button"
                onClick={() => setSelectedCar(null)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal แก้ไขข้อมูลรถ */}
      {editingCar && (
        <div
          onClick={() => setEditingCar(null)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                แก้ไขข้อมูลรถ: {editingCar.brand} {editingCar.model} ({editingCar.year})
              </h3>
              <button
                type="button"
                onClick={() => setEditingCar(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ยี่ห้อ *
                  </label>
                  <input
                    type="text"
                    required
                    value={editBrand}
                    onChange={(e) => setEditBrand(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    รุ่น / รุ่นย่อย *
                  </label>
                  <input
                    type="text"
                    required
                    value={editModel}
                    onChange={(e) => setEditModel(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ปีรถ *
                  </label>
                  <input
                    type="number"
                    required
                    value={editYear}
                    onChange={(e) => setEditYear(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    เลขทะเบียน
                  </label>
                  <input
                    type="text"
                    value={editLicensePlate}
                    onChange={(e) => setEditLicensePlate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    สีรถ
                  </label>
                  <input
                    type="text"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    สถานะ
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as CarStatus)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="available">พร้อมขาย</option>
                    <option value="reserved">จองแล้ว</option>
                    <option value="sold">ขายแล้ว</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ราคาตั้งขาย
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    เงินดาวน์
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editDownPayment}
                    onChange={(e) => setEditDownPayment(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ค่างวด/เดือน
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editMonthlyInstallment}
                    onChange={(e) => setEditMonthlyInstallment(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    จำนวนงวด
                  </label>
                  <select
                    value={editInstallmentMonths}
                    onChange={(e) => setEditInstallmentMonths(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="48">48 งวด</option>
                    <option value="60">60 งวด</option>
                    <option value="72">72 งวด</option>
                    <option value="84">84 งวด</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  หมายเหตุย่อ
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  รายละเอียดเพิ่มเติม
                </label>
                <textarea
                  rows={3}
                  value={editDetails}
                  onChange={(e) => setEditDetails(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {/* จัดการรูปเดิมและเพิ่มรูปใหม่ */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-600">
                  รูปภาพที่มีอยู่ ({editExistingImages.length} รูป)
                </label>
                {editExistingImages.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {editExistingImages.map((url, idx) => (
                      <div
                        key={url + idx}
                        className="relative rounded-lg overflow-hidden border border-slate-200"
                      >
                        <img
                          src={url}
                          alt={`รูปเดิม ${idx + 1}`}
                          className="w-full h-16 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditExistingImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute top-1 right-1 bg-black/70 hover:bg-red-600 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleEditImagesChange}
                  className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-purple-50 file:px-3 file:py-1 file:text-xs file:font-medium file:text-purple-700"
                />

                {editNewPreviews.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                    {editNewPreviews.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative rounded-lg overflow-hidden border border-purple-300"
                      >
                        <img
                          src={src}
                          alt={`รูปใหม่ ${idx + 1}`}
                          className="w-full h-16 object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCar(null)}
                  className="border border-slate-300 text-slate-700 text-sm font-medium px-4 py-2 rounded-xl cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="bg-purple-700 hover:bg-purple-800 disabled:bg-purple-400 text-white text-sm font-medium px-5 py-2 rounded-xl cursor-pointer"
                >
                  {savingEdit ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}