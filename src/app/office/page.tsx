'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

type UserRole = 'owner' | 'staff';

interface StaffAccount {
  name: string;
  role: UserRole;
  roleLabel: string;
}

const OFFICE_ACCOUNTS: Record<string, StaffAccount> = {
  owner2026: { name: 'เจ้าของร้าน', role: 'owner', roleLabel: 'ผู้บริหาร (เห็นต้นทุน-กำไร)' },
  maturod2026: { name: 'ผู้จัดการ', role: 'owner', roleLabel: 'ผู้บริหาร (เห็นต้นทุน-กำไร)' },
  bank2026: { name: 'แบงค์', role: 'staff', roleLabel: 'ฝ่ายขาย / สำนักงาน' },
  golf2026: { name: 'กอล์ฟ', role: 'staff', roleLabel: 'ฝ่ายขาย / สำนักงาน' },
};

const OFFICE_SESSION_KEY = 'maturod_office_user_v1';

interface CarProfitItem {
  id: string;
  car_code?: string | null;
  brand: string;
  model: string;
  year: number;
  plate: string;
  status: 'available' | 'reserved' | 'sold';
  price?: number | null;
  cost_price?: number | null;
}

type DealStatus = 'booked' | 'submitted_finance' | 'approved' | 'delivered' | 'cancelled';

interface SalesDeal {
  id: string;
  car_code?: string | null;
  car_title: string;
  selling_price: number;
  down_payment: number;
  finance_bank?: string | null;
  customer_name: string;
  customer_phone: string;
  sales_person: string;
  deal_status: DealStatus;
  note?: string | null;
  created_at: string;
}

const DEAL_STATUS_MAP: Record<DealStatus, { label: string; badge: string }> = {
  booked: { label: '1. จองรถแล้ว', badge: 'bg-amber-100 text-amber-800 border-amber-300' },
  submitted_finance: { label: '2. ยื่นไฟแนนซ์แล้ว', badge: 'bg-blue-100 text-blue-800 border-blue-300' },
  approved: { label: '3. ไฟแนนซ์อนุมัติ', badge: 'bg-purple-100 text-purple-800 border-purple-300' },
  delivered: { label: '4. ส่งมอบรถเรียบร้อย', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  cancelled: { label: 'ยกเลิกเคส / คืนจอง', badge: 'bg-rose-100 text-rose-800 border-rose-300' },
};

type ExpenseApproval = 'pending' | 'approved' | 'rejected';

interface OfficeExpense {
  id: string;
  car_code?: string | null;
  category: string;
  description: string;
  amount: number;
  requested_by: string;
  expense_date: string;
  approval_status: ExpenseApproval;
  created_at: string;
}

const EXPENSE_CATEGORIES = [
  'ค่าเก็บงานสี / ตัวถัง',
  'ค่าซ่อมเครื่องยนต์ / ช่วงล่าง',
  'ค่าสปา / ล้างขัดเคลือบ',
  'ค่าน้ำมันรถ',
  'ค่าโอน / ภาษี / พ.ร.บ.',
  'เงินสดย่อยสำนักงาน / อื่นๆ',
];

function formatBaht(val: unknown): string {
  const num = Number(val);
  return Number.isFinite(num) ? num.toLocaleString('th-TH') : '0';
}

export default function OfficeManagementPage() {
  const [currentUser, setCurrentUser] = useState<StaffAccount | null>(null);
  const [passInput, setPassInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<'crm' | 'expenses' | 'profit'>('crm');
  const [isLoading, setIsLoading] = useState(false);

  const [cars, setCars] = useState<CarProfitItem[]>([]);
  const [deals, setDeals] = useState<SalesDeal[]>([]);
  const [expenses, setExpenses] = useState<OfficeExpense[]>([]);

  const [dealCarCode, setDealCarCode] = useState('');
  const [dealCarTitle, setDealCarTitle] = useState('');
  const [dealPrice, setDealPrice] = useState('');
  const [dealDown, setDealDown] = useState('');
  const [dealBank, setDealBank] = useState('TTB / ธนชาต');
  const [dealCustomerName, setDealCustomerName] = useState('');
  const [dealCustomerPhone, setDealCustomerPhone] = useState('');
  const [dealSalesPerson, setDealSalesPerson] = useState('แบงค์');
  const [dealNote, setDealNote] = useState('');
  const [dealFilter, setDealFilter] = useState<'all' | DealStatus>('all');

  const [expCarCode, setExpCarCode] = useState('');
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState('');
  const [expFilter, setExpFilter] = useState<'all' | ExpenseApproval>('all');

  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});
  const [savedCostId, setSavedCostId] = useState<string | null>(null);

  useEffect(() => {
    setExpDate(new Date().toISOString().split('T')[0]);
    try {
      const saved = window.sessionStorage.getItem(OFFICE_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.name && parsed?.role) {
          setCurrentUser(parsed);
          if (parsed.role === 'owner') setActiveTab('profit');
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (currentUser) loadOfficeData();
  }, [currentUser]);

  async function loadOfficeData() {
    if (!supabase) return;
    setIsLoading(true);
    try {
      const [carsRes, dealsRes, expRes] = await Promise.all([
        supabase
          .from('cars')
          .select('id, car_code, brand, model, year, plate, status, price, cost_price')
          .order('created_at', { ascending: false }),
        supabase.from('sales_deals').select('*').order('created_at', { ascending: false }),
        supabase.from('office_expenses').select('*').order('created_at', { ascending: false }),
      ]);
      if (Array.isArray(carsRes.data)) {
        const list = carsRes.data as CarProfitItem[];
        setCars(list);
        const drafts: Record<string, string> = {};
        list.forEach((c) => {
          drafts[c.id] = c.cost_price ? String(c.cost_price) : '0';
        });
        setCostDrafts(drafts);
      }
      if (Array.isArray(dealsRes.data)) setDeals(dealsRes.data as SalesDeal[]);
      if (Array.isArray(expRes.data)) setExpenses(expRes.data as OfficeExpense[]);
    } finally {
      setIsLoading(false);
    }
  }

    function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const account = OFFICE_ACCOUNTS[passInput.trim()];
    if (!account) {
      setLoginError('รหัสผ่านพนักงานไม่ถูกต้อง กรุณาลองใหม่');
      return;
    }
    setCurrentUser(account);
    setPassInput('');
    setLoginError('');
    setActiveTab(account.role === 'owner' ? 'profit' : 'crm');
    if (account.role !== 'owner') setDealSalesPerson(account.name);
    try {
      window.sessionStorage.setItem(OFFICE_SESSION_KEY, JSON.stringify(account));
    } catch {}
  }

  function handleLogout() {
    setCurrentUser(null);
    try {
      window.sessionStorage.removeItem(OFFICE_SESSION_KEY);
    } catch {}
  }

  function handleSelectCarForDeal(code: string) {
    setDealCarCode(code);
    const matched = cars.find(
      (c) => c.car_code && c.car_code.toLowerCase() === code.trim().toLowerCase()
    );
    if (matched) {
      setDealCarTitle(`${matched.brand} ${matched.model} ปี ${matched.year}`);
      if (matched.price) setDealPrice(String(matched.price));
    }
  }

  async function handleAddDeal(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !dealCarTitle.trim() || !dealCustomerName.trim()) return;
    const { data } = await supabase
      .from('sales_deals')
      .insert({
        car_code: dealCarCode.trim().toUpperCase() || null,
        car_title: dealCarTitle.trim(),
        selling_price: Number(dealPrice) || 0,
        down_payment: Number(dealDown) || 0,
        finance_bank: dealBank.trim() || null,
        customer_name: dealCustomerName.trim(),
        customer_phone: dealCustomerPhone.trim() || '-',
        sales_person: dealSalesPerson,
        deal_status: 'booked',
        note: dealNote.trim() || null,
      })
      .select()
      .single();
    if (data) {
      setDeals((prev) => [data as SalesDeal, ...prev]);
      setDealCarCode('');
      setDealCarTitle('');
      setDealPrice('');
      setDealDown('');
      setDealCustomerName('');
      setDealCustomerPhone('');
      setDealNote('');
    }
  }

  async function handleUpdateDealStatus(id: string, status: DealStatus) {
    setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, deal_status: status } : d)));
    if (supabase) await supabase.from('sales_deals').update({ deal_status: status }).eq('id', id);
  }

  async function handleDeleteDeal(id: string) {
    if (!window.confirm('ยืนยันลบเคสลูกค้านี้ใช่หรือไม่?')) return;
    setDeals((prev) => prev.filter((d) => d.id !== id));
    if (supabase) await supabase.from('sales_deals').delete().eq('id', id);
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !currentUser || !expDesc.trim() || !expAmount) return;
    const { data } = await supabase
      .from('office_expenses')
      .insert({
        car_code: expCarCode.trim().toUpperCase() || null,
        category: expCategory,
        description: expDesc.trim(),
        amount: Number(expAmount) || 0,
        requested_by: currentUser.name,
        expense_date: expDate,
        approval_status: currentUser.role === 'owner' ? 'approved' : 'pending',
      })
      .select()
      .single();
    if (data) {
      setExpenses((prev) => [data as OfficeExpense, ...prev]);
      setExpCarCode('');
      setExpDesc('');
      setExpAmount('');
    }
  }

  async function handleApproveExpense(id: string, status: ExpenseApproval) {
    setExpenses((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, approval_status: status } : ex))
    );
    if (supabase) {
      await supabase.from('office_expenses').update({ approval_status: status }).eq('id', id);
    }
  }

  async function handleDeleteExpense(id: string) {
    if (!window.confirm('ยืนยันลบรายการเบิกจ่ายนี้ใช่หรือไม่?')) return;
    setExpenses((prev) => prev.filter((ex) => ex.id !== id));
    if (supabase) await supabase.from('office_expenses').delete().eq('id', id);
  }

  async function handleSaveCarCost(carId: string) {
    if (!supabase) return;
    const costNum = Number(costDrafts[carId]) || 0;
    setCars((prev) => prev.map((c) => (c.id === carId ? { ...c, cost_price: costNum } : c)));
    await supabase.from('cars').update({ cost_price: costNum }).eq('id', carId);
    setSavedCostId(carId);
    setTimeout(() => setSavedCostId(null), 2000);
  }

  const approvedExpenseByCar = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((ex) => {
      if (ex.approval_status === 'approved' && ex.car_code) {
        const key = ex.car_code.trim().toUpperCase();
        map[key] = (map[key] || 0) + (Number(ex.amount) || 0);
      }
    });
    return map;
  }, [expenses]);

  const totalPendingExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.approval_status === 'pending')
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [expenses]
  );

  const totalApprovedExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.approval_status === 'approved')
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [expenses]
  );

    if (!currentUser) {
    return (
      <div className="min-h-screen bg-purple-950 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border-2 border-amber-300 space-y-5"
        >
          <div className="text-center space-y-1">
            <span className="inline-block text-[11px] font-extrabold px-3 py-0.5 rounded-full bg-purple-100 text-purple-900">
              MATUROD OFFICE SYSTEM
            </span>
            <h1 className="text-2xl font-extrabold text-slate-950">
              ระบบสำนักงาน มธุรส รถมือสอง
            </h1>
            <p className="text-xs text-slate-500">
              กรุณากรอกรหัสผ่านประจำตัวพนักงานหรือผู้บริหารเพื่อเข้าใช้งาน
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              รหัสผ่านเข้าสำนักงาน (Passcode)
            </label>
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
            className="w-full py-3 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-extrabold text-sm cursor-pointer transition"
          >
            เข้าสู่ระบบสำนักงาน
          </button>
          <div className="text-center pt-1">
            <Link href="/" className="text-xs font-semibold text-purple-800 hover:underline">
              ← กลับหน้าสต๊อกรถหน้าร้าน
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-12">
      <header className="bg-purple-950 text-white border-b border-purple-800 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-300 text-purple-950">
                OFFICE
              </span>
              <h1 className="text-base sm:text-lg font-extrabold">
                ระบบสำนักงาน มธุรส รถมือสอง
              </h1>
            </div>
            <p className="text-xs text-purple-200 mt-0.5">
              ผู้ใช้งาน: <strong className="text-amber-300">{currentUser.name}</strong> ({currentUser.roleLabel})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={loadOfficeData} className="px-3 py-1.5 rounded-xl bg-purple-800 hover:bg-purple-700 text-xs font-bold cursor-pointer">
              {isLoading ? 'กำลังโหลด...' : 'รีเฟรชข้อมูล'}
            </button>
            <Link href="/" className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">
              หน้าเว็บลูกค้า
            </Link>
            <button type="button" onClick={handleLogout} className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold cursor-pointer">
              ออกจากระบบ
            </button>
          </div>
        </div>
        <div className="bg-purple-900/90 border-t border-purple-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap gap-2">
            {currentUser.role === 'owner' && (
              <button
                type="button"
                onClick={() => setActiveTab('profit')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  activeTab === 'profit' ? 'bg-amber-300 text-purple-950' : 'bg-purple-950/60 text-purple-100 hover:bg-purple-800'
                }`}
              >
                1. สต๊อกรถ & ต้นทุน-กำไร (ผู้บริหาร)
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('crm')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                activeTab === 'crm' ? 'bg-amber-300 text-purple-950' : 'bg-purple-950/60 text-purple-100 hover:bg-purple-800'
              }`}
            >
              {currentUser.role === 'owner' ? '2.' : '1.'} งานขาย & จัดไฟแนนซ์ ({deals.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('expenses')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                activeTab === 'expenses' ? 'bg-amber-300 text-purple-950' : 'bg-purple-950/60 text-purple-100 hover:bg-purple-800'
              }`}
            >
              {currentUser.role === 'owner' ? '3.' : '2.'} เบิกเงินสดย่อย & ค่าเก็บงาน ({expenses.length})
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {activeTab === 'profit' && currentUser.role === 'owner' && (
          <section className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl p-4 border border-slate-200">
                <p className="text-xs font-bold text-slate-500">รถในสต๊อกทั้งหมด</p>
                <p className="text-2xl font-extrabold text-purple-950 mt-1">{cars.length} คัน</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200">
                <p className="text-xs font-bold text-slate-500">รถพร้อมขาย</p>
                <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {cars.filter((c) => c.status === 'available').length} คัน
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200">
                <p className="text-xs font-bold text-slate-500">ค่าเก็บงานอนุมัติแล้วรวม</p>
                <p className="text-2xl font-extrabold text-amber-700 mt-1">{formatBaht(totalApprovedExpenses)} บ.</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200">
                <p className="text-xs font-bold text-slate-500">ยอดเบิกรออนุมัติ</p>
                <p className="text-2xl font-extrabold text-rose-700 mt-1">{formatBaht(totalPendingExpenses)} บ.</p>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-950">ตารางเช็กสต๊อก & คำนวณต้นทุน-กำไรรายคัน</h2>
                <p className="text-xs text-slate-500">ระบบดึงค่าเก็บงาน/ค่าซ่อมที่อนุมัติแล้วตามรหัสรถมาบวกเข้ากับราคาทุนรับเข้าให้อัตโนมัติ</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-purple-950 text-white">
                      <th className="p-3 rounded-tl-xl">รหัส / รถยนต์</th>
                      <th className="p-3">สถานะ</th>
                      <th className="p-3">ราคาขายหน้าร้าน</th>
                      <th className="p-3">ราคาทุนรับเข้า (บาท)</th>
                      <th className="p-3">ค่าเก็บงานรวม</th>
                      <th className="p-3">ต้นทุนสุทธิ</th>
                      <th className="p-3 rounded-tr-xl">กำไรคาดการณ์</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {cars.map((car) => {
                      const codeKey = car.car_code?.trim().toUpperCase() || '';
                      const repairCost = codeKey ? approvedExpenseByCar[codeKey] || 0 : 0;
                      const baseCost = Number(costDrafts[car.id] ?? car.cost_price ?? 0);
                      const totalCost = baseCost + repairCost;
                      const sellPrice = Number(car.price) || 0;
                      const profit = sellPrice - totalCost;
                      return (
                        <tr key={car.id} className="hover:bg-purple-50/40">
                          <td className="p-3">
                            <p className="font-extrabold text-purple-950">
                              {car.car_code ? `[${car.car_code}] ` : ''}{car.brand} {car.model} ปี {car.year}
                            </p>
                            <p className="text-[11px] text-slate-500">ทะเบียน: {car.plate}</p>
                          </td>
                          <td className="p-3">
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              car.status === 'available' ? 'bg-emerald-100 text-emerald-800' : car.status === 'reserved' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {car.status === 'available' ? 'พร้อมขาย' : car.status === 'reserved' ? 'ติดจอง' : 'ขายแล้ว'}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-slate-900">{formatBaht(sellPrice)} บ.</td>
                          <td className="p-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                value={costDrafts[car.id] ?? '0'}
                                onChange={(e) => setCostDrafts((prev) => ({ ...prev, [car.id]: e.target.value }))}
                                className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveCarCost(car.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-purple-900 hover:bg-purple-800 text-white text-[11px] font-bold cursor-pointer"
                              >
                                {savedCostId === car.id ? 'บันทึกแล้ว' : 'บันทึก'}
                              </button>
                            </div>
                          </td>
                          <td className="p-3 font-semibold text-amber-700">+{formatBaht(repairCost)} บ.</td>
                          <td className="p-3 font-bold text-slate-800">{formatBaht(totalCost)} บ.</td>
                          <td className="p-3">
                            <span className={`font-extrabold ${profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                              {profit >= 0 ? '+' : ''}{formatBaht(profit)} บ.
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
{activeTab === 'crm' && (
          <section className="space-y-6">
            <form
              onSubmit={handleAddDeal}
              className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-lg font-extrabold text-slate-950">
                บันทึกเคสลูกค้าจองรถ & ยื่นจัดไฟแนนซ์ใหม่
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">รหัสรถ (พิมพ์เพื่อดึงข้อมูล)</label>
                  <input
                    type="text"
                    value={dealCarCode}
                    onChange={(e) => handleSelectCarForDeal(e.target.value)}
                    placeholder="เช่น MT-005"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="font-bold text-slate-700">รุ่นรถยนต์ *</label>
                  <input
                    type="text"
                    required
                    value={dealCarTitle}
                    onChange={(e) => setDealCarTitle(e.target.value)}
                    placeholder="เช่น Toyota Yaris ATIV 1.2 ปี 2022"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เซลส์ผู้ดูแลเคส *</label>
                  <select
                    value={dealSalesPerson}
                    onChange={(e) => setDealSalesPerson(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="แบงค์">แบงค์</option>
                    <option value="กอล์ฟ">กอล์ฟ</option>
                    <option value="หน้าร้าน / เจ้าของ">หน้าร้าน / เจ้าของ</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ชื่อลูกค้า *</label>
                  <input
                    type="text"
                    required
                    value={dealCustomerName}
                    onChange={(e) => setDealCustomerName(e.target.value)}
                    placeholder="ชื่อ-นามสกุล หรือชื่อเล่น"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เบอร์โทรลูกค้า *</label>
                  <input
                    type="tel"
                    required
                    value={dealCustomerPhone}
                    onChange={(e) => setDealCustomerPhone(e.target.value)}
                    placeholder="08x-xxx-xxxx"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ธนาคาร / ไฟแนนซ์ที่ยื่น</label>
                  <input
                    type="text"
                    value={dealBank}
                    onChange={(e) => setDealBank(e.target.value)}
                    placeholder="เช่น TTB, กรุงศรี, ซื้อสด"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ราคาขาย / เงินดาวน์ (บาท)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={dealPrice}
                      onChange={(e) => setDealPrice(e.target.value)}
                      placeholder="ราคาขาย"
                      className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                    <input
                      type="number"
                      value={dealDown}
                      onChange={(e) => setDealDown(e.target.value)}
                      placeholder="เงินดาวน์"
                      className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={dealNote}
                  onChange={(e) => setDealNote(e.target.value)}
                  placeholder="หมายเหตุเพิ่มเติม (เช่น เอกสารที่ขาด, วันนัดเซ็นสัญญา)"
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs font-extrabold cursor-pointer shrink-0"
                >
                  + บันทึกเคสลูกค้าใหม่
                </button>
              </div>
            </form>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-950">
                  ติดตามสถานะเคสลูกค้า & จัดไฟแนนซ์ ({deals.length} เคส)
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'booked', 'submitted_finance', 'approved', 'delivered', 'cancelled'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDealFilter(st)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          dealFilter === st
                            ? 'bg-purple-900 text-white border-purple-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {st === 'all' ? 'ทั้งหมด' : DEAL_STATUS_MAP[st].label}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {deals
                  .filter((d) => (dealFilter === 'all' ? true : d.deal_status === dealFilter))
                  .map((deal) => {
                    const st = DEAL_STATUS_MAP[deal.deal_status] || DEAL_STATUS_MAP.booked;
                    return (
                      <div key={deal.id} className="rounded-2xl border border-purple-200 bg-purple-50/30 p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-extrabold text-purple-950">
                              {deal.car_code ? `[${deal.car_code}] ` : ''}
                              {deal.car_title}
                            </p>
                            <p className="text-xs font-semibold text-slate-600">
                              ราคา {formatBaht(deal.selling_price)} บ. • ดาวน์ {formatBaht(deal.down_payment)} บ.
                            </p>
                          </div>
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${st.badge}`}>
                            {st.label}
                          </span>
                        </div>
                        <div className="bg-white rounded-xl p-3 border border-purple-100 text-xs space-y-1">
                          <p>
                            <strong>ลูกค้า:</strong> {deal.customer_name} ({deal.customer_phone})
                          </p>
                          <p>
                            <strong>ไฟแนนซ์:</strong> {deal.finance_bank || '-'} • <strong>เซลส์:</strong>{' '}
                            {deal.sales_person}
                          </p>
                          {deal.note && <p className="text-slate-600">หมายเหตุ: {deal.note}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={deal.deal_status}
                            onChange={(e) => handleUpdateDealStatus(deal.id, e.target.value as DealStatus)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                          >
                            <option value="booked">1. จองรถแล้ว</option>
                            <option value="submitted_finance">2. ยื่นไฟแนนซ์แล้ว</option>
                            <option value="approved">3. ไฟแนนซ์อนุมัติ</option>
                            <option value="delivered">4. ส่งมอบรถเรียบร้อย</option>
                            <option value="cancelled">ยกเลิกเคส / คืนจอง</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDeleteDeal(deal.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                          >
                            ลบ
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
            </section>

            )}
            {activeTab === 'expenses' && (
          <section className="space-y-6">
            <form
              onSubmit={handleAddExpense}
              className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="text-lg font-extrabold text-slate-950">
                  บันทึกรายการเบิกเงินสดย่อย & ค่าเก็บงานรถ
                </h2>
                <p className="text-xs text-slate-500">
                  หากระบุรหัสรถ (เช่น MT-005) ระบบจะนำยอดที่อนุมัติแล้วไปรวมเป็นต้นทุนของรถคันนั้นให้อัตโนมัติ
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">รหัสรถ (ถ้ามี)</label>
                  <input
                    type="text"
                    value={expCarCode}
                    onChange={(e) => setExpCarCode(e.target.value)}
                    placeholder="เช่น MT-005 หรือเว้นว่าง"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">หมวดหมู่ค่าใช้จ่าย</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="font-bold text-slate-700">รายละเอียดรายการ *</label>
                  <input
                    type="text"
                    required
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    placeholder="เช่น เปลี่ยนถ่ายน้ำมันเครื่อง + กรอง, เก็บสีกันชนหน้า"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">จำนวนเงิน (บาท) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-700">วันที่ทำรายการ:</span>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300"
                  />
                  <span className="text-slate-500">
                    ผู้ขอเบิก: <strong>{currentUser.name}</strong>
                  </span>
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  + บันทึกรายการเบิกจ่าย
                </button>
              </div>
            </form>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-950">
                    ประวัติการเบิกจ่าย & อนุมัติยอด ({expenses.length} รายการ)
                  </h2>
                  <p className="text-xs text-slate-600">
                    อนุมัติแล้ว: <strong className="text-emerald-700">{formatBaht(totalApprovedExpenses)} บ.</strong> •
                    รออนุมัติ: <strong className="text-amber-700">{formatBaht(totalPendingExpenses)} บ.</strong>
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setExpFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        expFilter === st
                          ? 'bg-purple-900 text-white border-purple-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {st === 'all'
                        ? 'ทั้งหมด'
                        : st === 'pending'
                        ? 'รออนุมัติ'
                        : st === 'approved'
                        ? 'อนุมัติแล้ว'
                        : 'ไม่อนุมัติ'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                      <th className="p-3">วันที่</th>
                      <th className="p-3">รหัสรถ</th>
                      <th className="p-3">หมวดหมู่ / รายละเอียด</th>
                      <th className="p-3">ผู้เบิก</th>
                      <th className="p-3">จำนวนเงิน</th>
                      <th className="p-3">สถานะ</th>
                      <th className="p-3">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {expenses
                      .filter((ex) => (expFilter === 'all' ? true : ex.approval_status === expFilter))
                      .map((ex) => (
                        <tr key={ex.id} className="hover:bg-slate-50">
                          <td className="p-3 whitespace-nowrap">{ex.expense_date}</td>
                          <td className="p-3 font-extrabold text-purple-900">{ex.car_code || '-'}</td>
                          <td className="p-3">
                            <p className="font-bold text-slate-900">{ex.category}</p>
                            <p className="text-slate-600">{ex.description}</p>
                          </td>
                          <td className="p-3 font-semibold">{ex.requested_by}</td>
                          <td className="p-3 font-extrabold text-slate-950">{formatBaht(ex.amount)} บ.</td>
                          <td className="p-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-bold ${
                                ex.approval_status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ex.approval_status === 'pending'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {ex.approval_status === 'approved'
                                ? 'อนุมัติแล้ว'
                                : ex.approval_status === 'pending'
                                ? 'รออนุมัติ'
                                : 'ไม่อนุมัติ'}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-1.5">
                              {currentUser.role === 'owner' && ex.approval_status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveExpense(ex.id, 'approved')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                                  >
                                    อนุมัติ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveExpense(ex.id, 'rejected')}
                                    className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold cursor-pointer"
                                  >
                                    ตีกลับ
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteExpense(ex.id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer"
                              >
                                ลบ
                              </button>
                            </div>
                          </td>
                        </tr>
                                              ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
