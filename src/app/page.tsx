'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type CarStatus = 'available' | 'reserved' | 'sold';

interface Car {
  id: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  price: number | null;
  monthly_installment: number | null;
  status: CarStatus;
  image_url: string | null;
  details: string | null;
}

const PASSCODE = 'maturod1978';

export default function HomePage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [pin, setPin] = useState('');
  const [cars, setCars] = useState<Car[]>([]);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(2026);
  const [price, setPrice] = useState('');
  const [monthly, setMonthly] = useState('');
  const [status, setStatus] = useState<CarStatus>('available');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadCars() {
    const { data } = await supabase.from('cars').select('*').order('created_at', { ascending: false });
    setCars((data as Car[]) || []);
  }

  useEffect(() => {
    if (sessionStorage.getItem('maturod_admin') === '1') setIsAdmin(true);
    loadCars();
  }, []);

  function unlock() {
    if (pin.trim() === PASSCODE) {
      sessionStorage.setItem('maturod_admin', '1');
      setIsAdmin(true);
      setPin('');
    } else {
      alert('รหัสผ่านไม่ถูกต้อง');
    }
  }

  function lock() {
    sessionStorage.removeItem('maturod_admin');
    setIsAdmin(false);
  }

  async function addCar(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !brand.trim() || !model.trim()) return;
    setSaving(true);

    let imageUrl: string | null = null;
    if (file) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('car-images').upload(path, file);
      if (!error) {
        imageUrl = supabase.storage.from('car-images').getPublicUrl(path).data.publicUrl;
      }
    }

    await supabase.from('cars').insert([{
      brand: brand.trim(),
      model: model.trim(),
      year: Number(year),
      price: price ? Number(price) : null,
      monthly_installment: monthly ? Number(monthly) : null,
      status,
      image_url: imageUrl,
    }]);

    setBrand(''); setModel(''); setPrice(''); setMonthly(''); setFile(null); setStatus('available');
    setSaving(false);
    await loadCars();
  }

  async function changeStatus(id: string, next: CarStatus) {
    if (!isAdmin) return;
    await supabase.from('cars').update({ status: next }).eq('id', id);
    await loadCars();
  }

  async function removeCar(id: string) {
    if (!isAdmin || !confirm('ลบรถคันนี้?')) return;
    await supabase.from('cars').delete().eq('id', id);
    await loadCars();
  }

  const shownCars = isAdmin ? cars : cars.filter((c) => c.status === 'available');

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 space-y-6">
      <header className="max-w-6xl mx-auto bg-white rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-purple-700">MATUROD CAR CENTER</p>
          <h1 className="text-2xl font-bold">มธุรส รถมือสอง</h1>
        </div>

        {isAdmin ? (
          <button onClick={lock} className="border px-4 py-2 rounded-xl text-sm cursor-pointer">
            ล็อกสิทธิ์
          </button>
        ) : (
          <div className="flex gap-2">
            <input
              type="password"
              placeholder="รหัสผ่านหลังบ้าน"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="border rounded-xl px-3 py-2 text-sm"
            />
            <button onClick={unlock} className="bg-purple-700 text-white px-4 py-2 rounded-xl text-sm cursor-pointer">
              ปลดล็อก
            </button>
          </div>
        )}
      </header>

      {isAdmin && (
        <form onSubmit={addCar} className="max-w-6xl mx-auto bg-white rounded-2xl border p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required placeholder="ยี่ห้อ *" value={brand} onChange={(e) => setBrand(e.target.value)} className="border rounded-xl px-3 py-2 text-sm" />
          <input required placeholder="รุ่น *" value={model} onChange={(e) => setModel(e.target.value)} className="border rounded-xl px-3 py-2 text-sm" />
          <input type="number" required value={year} onChange={(e) => setYear(Number(e.target.value))} className="border rounded-xl px-3 py-2 text-sm" />
          <input type="number" placeholder="ราคา" value={price} onChange={(e) => setPrice(e.target.value)} className="border rounded-xl px-3 py-2 text-sm" />
          <input type="number" placeholder="ผ่อน/เดือน" value={monthly} onChange={(e) => setMonthly(e.target.value)} className="border rounded-xl px-3 py-2 text-sm" />
          <select value={status} onChange={(e) => setStatus(e.target.value as CarStatus)} className="border rounded-xl px-3 py-2 text-sm bg-white">
            <option value="available">พร้อมขาย</option>
            <option value="reserved">จองแล้ว</option>
            <option value="sold">ขายแล้ว</option>
          </select>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="border rounded-xl px-3 py-1.5 text-sm sm:col-span-2" />
          <button type="submit" disabled={saving} className="bg-purple-700 text-white rounded-xl px-4 py-2 text-sm cursor-pointer">
            {saving ? 'กำลังบันทึก...' : 'เพิ่มรถ'}
          </button>
        </form>
      )}

      <section className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {shownCars.map((car) => (
          <div key={car.id} className="bg-white rounded-2xl border overflow-hidden flex flex-col">
            <div className="h-44 bg-slate-100">
              {car.image_url ? (
                <img src={car.image_url} alt={car.model} className="w-full h-full object-cover" />
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">ไม่มีรูป</div>
              )}
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="font-bold">{car.brand} {car.model} ({car.year})</div>
                <div className="text-purple-800 font-bold mt-1">
                  {car.price ? `${car.price.toLocaleString()} บาท` : 'สอบถามราคา'}
                </div>
                {car.monthly_installment && (
                  <div className="text-xs text-emerald-700">
                    ผ่อน {car.monthly_installment.toLocaleString()} บ./ด.
                  </div>
                )}
              </div>

              {isAdmin && (
                <div className="flex items-center justify-between pt-2 border-t gap-2">
                  <select value={car.status} onChange={(e) => changeStatus(car.id, e.target.value as CarStatus)} className="border rounded-lg px-2 py-1 text-xs bg-white">
                    <option value="available">พร้อมขาย</option>
                    <option value="reserved">จองแล้ว</option>
                    <option value="sold">ขายแล้ว</option>
                  </select>
                  <button onClick={() => removeCar(car.id)} className="text-xs text-red-600 border border-red-200 px-2.5 py-1 rounded-lg cursor-pointer">
                    ลบ
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}