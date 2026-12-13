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
  lineUrl: 'https://line.me/ti/p/~0828533440',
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

  // ฟอร์มเพิ่มรถ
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

  // Modal ดูรายละเอียด + แกลเลอรีรูป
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
        {/* ส่วนหัว */}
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
                <span className