"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { CarItem, formatBaht } from "@/types/car";

const INITIAL_FORM = {
  title: "",
  brand: "",
  model: "",
  year: "",
    registration_year: "",

  price: "",
  mileage: "",
  status: "พร้อมขาย",
  image_url: "",
  description: "",
};

export default function AdminPage() {
  const [cars, setCars] = useState<CarItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [form, setForm] = useState(INITIAL_FORM);

  const fetchCars = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage("ยังไม่พบการตั้งค่า Supabase URL / Key");
      setCars([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("cars")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      setMessage(`โหลดข้อมูลรถไม่สำเร็จ: ${error.message}`);
      setCars([]);
    } else {
      setCars((data as CarItem[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  async function handleAddCar(e: FormEvent) {
    e.preventDefault();
    setMessage("");

    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage("ยังไม่พบการตั้งค่า Supabase");
      return;
    }

    if (!form.title.trim() || !form.price) {
      setMessage("กรุณากรอกชื่อรถและราคาขาย");
      return;
    }

    setSubmitting(true);
    const payload = {
      title: form.title.trim(),
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      year: form.year.trim() || null,
            registration_year: form.registration_year.trim() ? Number(form.registration_year.trim()) : null,

      price: Number(form.price) || 0,
      mileage: form.mileage.trim() || null,
      status: form.status || "พร้อมขาย",
      image_url: form.image_url.trim() || null,
      description: form.description.trim() || null,
    };

    const { error } = await supabase.from("cars").insert(payload);
    setSubmitting(false);

    if (error) {
      setMessage(`บันทึกรถไม่สำเร็จ: ${error.message}`);
      return;
    }

    setForm(INITIAL_FORM);
    setMessage("เพิ่มรายการรถเรียบร้อยแล้ว");
    await fetchCars();
  }

  async function handleToggleStatus(car: CarItem) {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage("ยังไม่พบการตั้งค่า Supabase");
      return;
    }

    const nextStatus = car.status === "จองแล้ว" ? "พร้อมขาย" : "จองแล้ว";
    const { error } = await supabase
      .from("cars")
      .update({ status: nextStatus })
      .eq("id", car.id);

    if (error) {
      setMessage(`อัปเดตสถานะไม่สำเร็จ: ${error.message}`);
      return;
    }
    await fetchCars();
  }

  async function handleDeleteCar(id: string) {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage("ยังไม่พบการตั้งค่า Supabase");
      return;
    }

    const { error } = await supabase.from("cars").delete().eq("id", id);
    if (error) {
      setMessage(`ลบรายการรถไม่สำเร็จ: ${error.message}`);
      return;
    }
    await fetchCars();
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-purple-950 px-6 py-5 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-purple-200">
              MATUROD CAR CENTER
            </p>
            <h1 className="text-2xl font-bold">ระบบจัดการสต็อกรถยนต์ (Admin)</h1>
          </div>
          <button
            type="button"
            onClick={fetchCars}
            className="rounded-xl bg-white/15 px-4 py-2 text-sm font-medium hover:bg-white/25"
          >
            รีเฟรชข้อมูล
          </button>
        </div>

        {message && (
          <div className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-950">
            {message}
          </div>
        )}

        <form
          onSubmit={handleAddCar}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-purple-950">เพิ่มรถยนต์เข้าสต็อก</h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              placeholder="ชื่อรุ่นรถ เช่น Toyota Yaris 1.2 G"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="ยี่ห้อ (ไม่บังคับ)"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="รุ่นย่อย / โมเดล (ไม่บังคับ)"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="ปีรถ เช่น 2021"
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
                    <input
          type="text"
          placeholder="ปีที่จดทะเบียน เช่น 2022"
          value={form.registration_year}
          onChange={(e) => setForm({ ...form, registration_year: e.target.value })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />

            <input
              type="number"
              placeholder="ราคาขาย (บาท)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="เลขไมล์ เช่น 45000"
              value={form.mileage}
              onChange={(e) => setForm({ ...form, mileage: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="พร้อมขาย">พร้อมขาย</option>
              <option value="จองแล้ว">จองแล้ว</option>
            </select>
            <input
              type="text"
              placeholder="ลิงก์รูปภาพ (URL)"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
            />
          </div>

          <textarea
            rows={2}
            placeholder="รายละเอียดเพิ่มเติม / โปรโมชัน / ของแถม"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-purple-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
          >
            {submitting ? "กำลังบันทึก..." : "บันทึกรถยนต์"}
          </button>
        </form>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-purple-950">
            รายการรถในระบบ ({cars.length} คัน)
          </h2>

          {loading ? (
            <p className="py-6 text-sm text-slate-500">กำลังโหลดข้อมูล...</p>
          ) : cars.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">ยังไม่มีข้อมูลรถในระบบ</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {cars.map((car) => (
                <div
                  key={car.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="font-bold text-slate-900">{car.title}</p>
                    <p className="text-xs text-slate-500">
                      ราคา ฿{formatBaht(car.price)} • สถานะ: {car.status || "พร้อมขาย"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(car)}
                      className="rounded-lg border border-purple-300 px-3 py-1.5 text-xs font-semibold text-purple-900 hover:bg-purple-50"
                    >
                      สลับสถานะ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCar(car.id)}
                      className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      ลบ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}