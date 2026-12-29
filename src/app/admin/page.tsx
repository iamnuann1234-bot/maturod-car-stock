"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase";
import { CarItem, formatBaht } from "@/types/car";

const adminSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const adminSupabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const authSupabase =
  adminSupabaseUrl && adminSupabaseAnonKey
    ? createClient(adminSupabaseUrl, adminSupabaseAnonKey)
    : null;


interface InternalDoc {
  name: string;
  url: string;
  type: string;
  uploaded_at: string;
}

type CarItemExtended = CarItem & {
  cost_price?: number | null;
  intake_date?: string | null;
  repair_budget?: number | null;
  internal_docs?: InternalDoc[] | null;
};

const getTodayString = () => new Date().toISOString().split("T")[0];

const getInitialForm = () => ({
  title: "",
  brand: "",
  model: "",
  year: "",
  registration_year: "",
  price: "",
    discount_price: "",

  cost_price: "",
  repair_budget: "",
  intake_date: getTodayString(),
  mileage: "",
  status: "พร้อมขาย",
  image_url: "",
  description: "",
});

interface AdminSessionUser {
  name: string;
  role: "owner" | "staff";
  roleLabel: string;
}

const OFFICE_SESSION_KEY = "maturod_office_user_v1";

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState<AdminSessionUser | null>(null);
  const [passInput, setPassInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [cars, setCars] = useState<CarItemExtended[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadingDoc, setUploadingDoc] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [form, setForm] = useState(getInitialForm());
  const [internalDocs, setInternalDocs] = useState<InternalDoc[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(OFFICE_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.name && parsed?.role) {
          setCurrentUser(parsed);
        }
      }
    } catch {}
    setCheckingAuth(false);
  }, []);

     async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    const code = passInput.trim();
    if (!code) return;

    const sb = authSupabase || getSupabaseClient();
    if (!sb) {
      setLoginError("ไม่พบการเชื่อมต่อฐานข้อมูล Supabase");
      return;
    }

    const { data, error } = await sb
      .from("office_users")
      .select("*")
      .eq("passcode", code)
      .maybeSingle();

    if (error) {
      setLoginError(`เชื่อมต่อระบบสมาชิกไม่สำเร็จ: ${error.message}`);
      return;
    }

    if (!data) {
      setLoginError("รหัสผ่านไม่ถูกต้อง กรุณาใช้รหัสผ่านเดียวกับระบบสำนักงาน");
      return;
    }

    const isOwner = data.role === "admin" || data.role === "owner";
    const userObj: AdminSessionUser = {
      name: data.name,
      role: isOwner ? "owner" : "staff",
      roleLabel: isOwner ? "ผู้บริหาร / เจ้าของ" : "ฝ่ายขาย / สำนักงาน",
    };

    setCurrentUser(userObj);
    setPassInput("");
    setLoginError("");
    try {
      window.sessionStorage.setItem(OFFICE_SESSION_KEY, JSON.stringify(userObj));
    } catch {}
  }


  function handleAdminLogout() {
    setCurrentUser(null);
    try {
      window.sessionStorage.removeItem(OFFICE_SESSION_KEY);
    } catch {}
  }

  const fetchCars = useCallback(async () => {
    setLoading(true);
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
      setCars((data as CarItemExtended[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchCars();
    }
  }, [currentUser, fetchCars]);

  async function handleUploadInternalDocs(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage("ยังไม่พบการตั้งค่า Supabase");
      return;
    }

    setUploadingDoc(true);
    setMessage("");
    const uploadedList: InternalDoc[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileExt = file.name.split(".").pop();
      const safeFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
      const filePath = `internal/${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("car-docs")
        .upload(filePath, file);

      if (uploadError) {
        setMessage(`อัปโหลดไฟล์ "${file.name}" ไม่สำเร็จ: ${uploadError.message}`);
        continue;
      }

      const { data: publicUrlData } = supabase.storage
        .from("car-docs")
        .getPublicUrl(filePath);

      uploadedList.push({
        name: file.name,
        url: publicUrlData.publicUrl,
        type: file.type,
        uploaded_at: new Date().toISOString(),
      });
    }

    if (uploadedList.length > 0) {
      setInternalDocs((prev) => [...prev, ...uploadedList]);
      setMessage(`อัปโหลดเอกสารภายในสำเร็จ ${uploadedList.length} ไฟล์`);
    }

    setUploadingDoc(false);
    e.target.value = "";
  }

  function handleRemoveDoc(index: number) {
    setInternalDocs((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleStartEdit(car: CarItemExtended) {
    setEditingId(car.id);
    setForm({
      title: car.title || "",
      brand: car.brand || "",
      model: car.model || "",
          year: car.year ? String(car.year) : "",

      registration_year: car.registration_year ? String(car.registration_year) : "",
      price: car.price ? String(car.price) : "",
            discount_price: car.discount_price ? String(car.discount_price) : "",

      cost_price: car.cost_price ? String(car.cost_price) : "",
      repair_budget: car.repair_budget ? String(car.repair_budget) : "",
      intake_date: car.intake_date || getTodayString(),
         mileage: car.mileage ? String(car.mileage) : "",

      status: car.status || "พร้อมขาย",
      image_url: car.image_url || "",
      description: car.description || "",
    });
    setInternalDocs(Array.isArray(car.internal_docs) ? car.internal_docs : []);
    setMessage(`กำลังแก้ไขข้อมูล: ${car.title}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(getInitialForm());
    setInternalDocs([]);
    setMessage("");
  }
  async function handleSaveCar(e: FormEvent) {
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
            discount_price: form.discount_price ? Number(form.discount_price) : null,

      cost_price: Number(form.cost_price) || 0,
      repair_budget: Number(form.repair_budget) || 0,
      intake_date: form.intake_date || getTodayString(),
      mileage: form.mileage.trim() || null,
      status: form.status || "พร้อมขาย",
      image_url: form.image_url.trim() || null,
      description: form.description.trim() || null,
      internal_docs: internalDocs,
    };

    if (editingId) {
      const { error } = await supabase.from("cars").update(payload).eq("id", editingId);
      setSubmitting(false);
      if (error) {
        setMessage(`อัปเดตข้อมูลรถไม่สำเร็จ: ${error.message}`);
        return;
      }
      setEditingId(null);
      setForm(getInitialForm());
      setInternalDocs([]);
      setMessage("บันทึกการแก้ไขข้อมูลรถและเอกสารเรียบร้อยแล้ว");
    } else {
      const { error } = await supabase.from("cars").insert(payload);
      setSubmitting(false);
      if (error) {
        setMessage(`บันทึกรถไม่สำเร็จ: ${error.message}`);
        return;
      }
      setForm(getInitialForm());
      setInternalDocs([]);
      setMessage("เพิ่มรายการรถเข้าสต็อกเรียบร้อยแล้ว");
    }

    await fetchCars();
  }

  async function handleToggleStatus(car: CarItemExtended) {
    const supabase = getSupabaseClient();
    if (!supabase) return;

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
    if (!confirm("ยืนยันการลบรายการรถคันนี้?")) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase.from("cars").delete().eq("id", id);
    if (error) {
      setMessage(`ลบรายการรถไม่สำเร็จ: ${error.message}`);
      return;
    }
    if (editingId === id) handleCancelEdit();
    await fetchCars();
  }
    if (checkingAuth) {
    return (
      <div className="min-h-screen bg-purple-950 flex items-center justify-center text-white text-sm font-bold">
        กำลังตรวจสอบสิทธิ์เข้าใช้งาน...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-purple-950 flex items-center justify-center p-4">
        <form
          onSubmit={handleAdminLogin}
          className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border-2 border-amber-300 space-y-5 text-slate-900"
        >
          <div className="text-center space-y-1">
            <span className="inline-block text-[11px] font-extrabold px-3 py-0.5 rounded-full bg-purple-100 text-purple-900">
              MATUROD STOCK ADMIN
            </span>
            <h1 className="text-2xl font-extrabold text-slate-950">ระบบจัดการสต็อกรถยนต์</h1>
            <p className="text-xs text-slate-500">ใช้รหัสผ่านเดียวกับระบบสำนักงาน (Office)</p>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">รหัสผ่านเข้าใช้งาน (Passcode)</label>
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="กรอกรหัสผ่านของคุณ..."
              required
              autoFocus
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
            />
            {loginError && <p className="text-xs font-bold text-rose-600">{loginError}</p>}
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-extrabold text-sm cursor-pointer"
          >
            เข้าสู่ระบบจัดการสต็อก
          </button>
          <div className="text-center">
            <a href="/" className="text-xs font-semibold text-purple-800 hover:underline">
              ← กลับหน้าสต๊อกรถหน้าร้าน
            </a>
          </div>
        </form>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-purple-950 px-6 py-5 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-purple-200">
              MATUROD CAR CENTER • ผู้ใช้งาน: {currentUser.name}
            </p>
            <h1 className="text-2xl font-bold">ระบบจัดการสต็อกรถยนต์ (Admin)</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/office"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-purple-950 hover:bg-amber-300"
            >
              ไปหน้าสำนักงาน
            </a>
            <button
              type="button"
              onClick={fetchCars}
              className="rounded-xl bg-white/15 px-4 py-2 text-sm font-medium hover:bg-white/25 cursor-pointer"
            >
              รีเฟรชข้อมูล
            </button>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold hover:bg-rose-700 cursor-pointer"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>


        {message && (
          <div className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-950">
            {message}
          </div>
        )}

        <form onSubmit={handleSaveCar} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-purple-950">
              {editingId ? "✏️ แก้ไขข้อมูลรถ & เอกสารภายใน" : "เพิ่มรถยนต์เข้าสต็อก"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                ยกเลิกการแก้ไข
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">ชื่อรุ่นรถ *</label>
              <input type="text" placeholder="เช่น Toyota Yaris 1.2 G" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">ยี่ห้อ</label>
              <input type="text" placeholder="เช่น Toyota" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">รุ่นย่อย / โมเดล</label>
              <input type="text" placeholder="เช่น 1.2 G AT" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">ปีผลิต (ค.ศ.)</label>
              <input type="text" placeholder="เช่น 2021" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">ปีที่จดทะเบียน (ค.ศ.)</label>
              <input type="text" placeholder="เช่น 2022" value={form.registration_year} onChange={(e) => setForm({ ...form, registration_year: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">เลขไมล์</label>
              <input type="text" placeholder="เช่น 45,000" value={form.mileage} onChange={(e) => setForm({ ...form, mileage: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <p className="mb-3 text-xs font-bold text-amber-900">ข้อมูลราคา & ต้นทุนรับเข้า (ต้นทุนจะแสดงเฉพาะหน้าผู้จัดการในระบบ Office)</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">ราคาตั้งขาย (บาท) *</label>
                <input type="number" placeholder="เช่น 359000" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold" />
              </div>
                            <div>
                <label className="mb-1 block text-xs font-bold text-rose-600">ราคาส่วนลด/โปรฯ (ถ้ามี)</label>
                <input type="number" placeholder="เช่น 349000" value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} className="w-full rounded-xl border border-rose-300 bg-white px-3 py-2 text-sm font-bold text-rose-600" />
              </div>


              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">ราคาทุนรับเข้า (ไม่บังคับ)</label>
                <input type="number" placeholder="ใส่ 0 หากยังไม่สรุปทุน" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">งบเก็บงานตั้งต้น (ไม่บังคับ)</label>
                <input type="number" placeholder="เช่น 10000" value={form.repair_budget} onChange={(e) => setForm({ ...form, repair_budget: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">วันที่รับรถเข้าสต็อก</label>
                <input type="date" value={form.intake_date} onChange={(e) => setForm({ ...form, intake_date: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">สถานะหน้าร้าน</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                <option value="พร้อมขาย">พร้อมขาย</option>
                <option value="จองแล้ว">จองแล้ว</option>
                <option value="ขายแล้ว">ขายแล้ว</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600">ลิงก์รูปภาพหลัก (URL หน้าร้าน)</label>
              <input type="text" placeholder="https://..." value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">รายละเอียดเพิ่มเติม / โปรโมชัน / ของแถม</label>
            <textarea rows={2} placeholder="รายละเอียดรถสำหรับแสดงให้ลูกค้าเห็น..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-indigo-950">📁 เอกสารภายใน (เฉพาะพนักงาน — ไม่แสดงบนหน้าเว็บลูกค้า)</p>
                <p className="text-[11px] text-slate-600">อัปโหลดสำเนาเล่มทะเบียน, หน้าป้ายภาษี, บุ๊คเซอร์วิส (รองรับไฟล์รูปภาพ และ PDF)</p>
              </div>
              <label className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
                {uploadingDoc ? "กำลังอัปโหลด..." : "+ เลือกไฟล์อัปโหลด"}
                <input type="file" multiple accept="image/*,.pdf" onChange={handleUploadInternalDocs} disabled={uploadingDoc} className="hidden" />
              </label>
            </div>

            {internalDocs.length > 0 && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {internalDocs.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs">
                    <a href={doc.url} target="_blank" rel="noreferrer" className="truncate font-medium text-indigo-700 hover:underline">
                      📄 {doc.name}
                    </a>
                    <button type="button" onClick={() => handleRemoveDoc(idx)} className="ml-2 shrink-0 font-semibold text-rose-600 hover:text-rose-800">
                      ลบ
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" disabled={submitting || uploadingDoc} className="rounded-xl bg-purple-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50">
              {submitting ? "กำลังบันทึก..." : editingId ? "บันทึกการแก้ไข" : "บันทึกรถยนต์เข้าสต็อก"}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancelEdit} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
                ยกเลิก
              </button>
            )}
          </div>
        </form>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-purple-950">รายการรถในระบบ ({cars.length} คัน)</h2>
          {loading ? (
            <p className="py-6 text-sm text-slate-500">กำลังโหลดข้อมูล...</p>
          ) : cars.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">ยังไม่มีข้อมูลรถในระบบ</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {cars.map((car) => {
                const docCount = Array.isArray(car.internal_docs) ? car.internal_docs.length : 0;
                return (
                  <div key={car.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">{car.title}</p>
                        {docCount > 0 && (
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                            📁 {docCount} เอกสาร
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        ราคาขาย ฿{formatBaht(car.price)}
                        {car.cost_price && car.cost_price > 0 ? ` • ทุน ฿${formatBaht(car.cost_price)}` : " • ทุน: รอลงข้อมูล"}
                        {` • รับเข้า: ${car.intake_date || "-"} • สถานะ: ${car.status || "พร้อมขาย"}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => handleStartEdit(car)} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100">
                        แก้ไข / แนบเอกสาร
                      </button>
                      <button type="button" onClick={() => handleToggleStatus(car)} className="rounded-lg border border-purple-300 px-3 py-1.5 text-xs font-semibold text-purple-900 hover:bg-purple-50">
                        สลับสถานะ
                      </button>
                      <button type="button" onClick={() => handleDeleteCar(car.id)} className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                        ลบ
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
