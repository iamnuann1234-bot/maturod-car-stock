"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { CarItem, formatBaht } from "@/types/car";

const LINE_URL = "https://line.me/R/ti/p/@vti8706t";

export default function HomePage() {
  const [cars, setCars] = useState<CarItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [search, setSearch] = useState<string>("");

  // ตัวคำนวณค่างวดแบบเร็วสำหรับลูกค้า
  const [carPrice, setCarPrice] = useState<number>(450000);
  const [downPayment, setDownPayment] = useState<number>(0);
  const [months, setMonths] = useState<number>(72);
  const [interestRate, setInterestRate] = useState<number>(3.29);

  useEffect(() => {
    let active = true;

    async function loadCars() {
      setLoading(true);
      setErrorMsg("");

      const supabase = getSupabaseClient();
      if (!supabase) {
        if (active) {
          setCars([]);
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from("cars")
        .select("*")
        .order("id", { ascending: false });

      if (!active) return;

      if (error) {
        setErrorMsg("ยังไม่สามารถโหลดรายการรถได้ในขณะนี้");
        setCars([]);
      } else {
        setCars((data as CarItem[]) || []);
      }
      setLoading(false);
    }

    loadCars();
    return () => {
      active = false;
    };
  }, []);

  const filteredCars = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cars;
    return cars.filter((car) => {
      const text = `${car.title ?? ""} ${car.brand ?? ""} ${car.model ?? ""} ${car.year ?? ""}`.toLowerCase();
      return text.includes(q);
    });
  }, [cars, search]);

  const monthlyInstallment = useMemo(() => {
    const principal = Math.max(0, carPrice - downPayment);
    const years = months / 12;
    const totalInterest = principal * (interestRate / 100) * years;
    const totalWithVat = (principal + totalInterest) * 1.07;
    return months > 0 ? Math.round(totalWithVat / months) : 0;
  }, [carPrice, downPayment, months, interestRate]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* ส่วนหัวแบรนด์ */}
      <header className="bg-gradient-to-r from-purple-950 via-purple-900 to-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-purple-200">
              มธุรส รถมือสอง • ศูนย์รถยนต์ศรีเมืองรัชดา 620 ธนบุรี
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              MATUROD CAR CENTER
            </h1>
            <p className="mt-1 text-sm text-purple-100">
              คัดรถคุณภาพ ไมล์แท้ ตรวจสอบได้ พร้อมให้คำปรึกษาการจัดไฟแนนซ์ครบวงจร
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={LINE_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              แอด LINE สอบถามรถ
            </a>
            <a
              href="tel:0942264455"
              className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              โทร 094-226-4455
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
        {/* ช่องค้นหารถ */}
        <section className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-purple-950">รถยนต์พร้อมจำหน่าย</h2>
              <p className="text-xs text-slate-500">
                พบรถทั้งหมด {filteredCars.length} คัน
              </p>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหารุ่นรถ เช่น Yaris, Civic, Fortuner..."
              className="w-full rounded-xl border border-slate-300 px-4 py-2 text-sm focus:border-purple-600 focus:outline-none sm:w-80"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              กำลังโหลดรายการรถยนต์...
            </div>
          ) : errorMsg ? (
            <div className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
              {errorMsg}
            </div>
          ) : filteredCars.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              ยังไม่มีรายการรถในระบบ หรือไม่พบรถที่ค้นหา
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCars.map((car) => (
                <article
                  key={car.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-purple-300"
                >
                  <div>
                    <div className="aspect-video w-full bg-slate-100">
                      {car.image_url ? (
                        <img
                          src={car.image_url}
                          alt={car.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                          MATUROD CAR CENTER
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-900">
                          {car.status || "พร้อมขาย"}
                        </span>
                        {car.year && (
                          <span className="text-xs text-slate-500">ปี {car.year}</span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-900">
                        {car.title}
                      </h3>
                      {car.mileage !== undefined && (
                        <p className="mt-1 text-xs text-slate-500">
                          เลขไมล์: {formatBaht(car.mileage)} กม.
                        </p>
                      )}
                      {car.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                          {car.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-3">
                    <div>
                      <p className="text-[11px] text-slate-500">ราคาขาย</p>
                      <p className="text-base font-bold text-purple-900">
                        ฿{formatBaht(car.price)}
                      </p>
                    </div>
                    <a
                      href={LINE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-purple-900 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-800"
                    >
                      สอบถามคันนี้
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ตัวคำนวณค่างวดเบื้องต้น */}
        <section className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-purple-950">คำนวณค่างวดโดยประมาณ</h2>
          <p className="mt-1 text-xs text-slate-500">
            ตัวเลขเบื้องต้นเพื่อประกอบการวางแผน สามารถปรับยอดจัดและงวดผ่อนได้ตามจริง
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-slate-700">
              ราคารถ (บาท)
              <input
                type="number"
                value={carPrice}
                onChange={(e) => setCarPrice(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              เงินดาวน์ (บาท)
              <input
                type="number"
                value={downPayment}
                onChange={(e) => setDownPayment(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              จำนวนงวด (เดือน)
              <select
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value={48}>48 งวด (4 ปี)</option>
                <option value={60}>60 งวด (5 ปี)</option>
                <option value={72}>72 งวด (6 ปี)</option>
                <option value={84}>84 งวด (7 ปี)</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              ดอกเบี้ยต่อปี (%)
              <input
                type="number"
                step="0.01"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-purple-50 p-4">
            <div>
              <p className="text-xs text-purple-800">ค่างวดต่อเดือนโดยประมาณ (รวม VAT 7%)</p>
              <p className="text-2xl font-extrabold text-purple-950">
                ฿{formatBaht(monthlyInstallment)} / เดือน
              </p>
            </div>
            <a
              href={LINE_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-purple-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800"
            >
              ขอใบเสนอราคาไฟแนนซ์
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}