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

const OFFICE_ACCOUNTS: Record<string, StaffAccount> = {};


const OFFICE_SESSION_KEY = 'maturod_office_user_v1';

const FINANCE_BANKS = [
  'TTB (ทีทีบีไดรฟ์ / ธนชาต)',
  'กรุงศรี ออโต้ (Krungsri Auto)',
  'เกียรตินาคินภัทร (KKP)',
  'ไทยพาณิชย์ (SCB)',
  'กสิกรไทย (KLeasing)',
  'ทิสโก้ (TISCO)',
  'กรุงไทย (Krungthai Auto)',
  'ซีไอเอ็มบี ไทย (CIMB)',
  'เงินติดล้อ / ศรีสวัสดิ์',
  'ไฟแนนซ์อื่นๆ / ลิสซิ่งนอก',
  'ซื้อเงินสด (Cash)',
];

interface InternalDoc {
  name: string;
  url: string;
  type: string;
  uploaded_at: string;
}

interface CarProfitItem {
  id: string;
  car_code?: string | null;
  title?: string | null;
  brand: string;
  model: string;
  year: number;
  registration_year?: number | null;
  plate: string;
  status: string;
  price?: number | null;
  cost_price?: number | null;
  actual_sold_price?: number | null;
  intake_date?: string | null;
  repair_budget?: number | null;
  internal_docs?: InternalDoc[] | null;
}


type DealStatus = 'booked' | 'submitted_finance' | 'approved' | 'delivered' | 'cancelled';

interface SalesDeal {
  id: string;
  car_code?: string | null;
  car_title: string;
  selling_price: number;
  down_payment: number;
  booking_fee?: number | null;
  booking_status?: string | null;
  finance_amount?: number | null;
  sub_down?: number | null;
  finance_com?: number | null;
    transfer_fee?: number | null;

  delivery_date?: string | null;
  delivery_mileage?: number | null;

  is_transferred?: boolean | null;
  is_finance_paid?: boolean | null;
  is_com_paid?: boolean | null;
  finance_bank?: string | null;
  customer_name: string;
  customer_phone: string;
  sales_person: string;
  deal_status: DealStatus;
  note?: string | null;
  contact_channel?: string | null;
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

interface OfficeDocument {
  id: string;
  doc_type: 'vat' | 'quotation';
  doc_number: string;
  doc_date: string;
  car_code?: string | null;
  car_title: string;
  customer_name: string;
  customer_tax_id?: string | null;
  customer_address?: string | null;
  customer_phone?: string | null;
  finance_bank?: string | null;
  down_payment: number;
  installment_months: number;
  monthly_installment: number;
  subtotal_amount: number;
  vat_amount: number;
  grand_total: number;
  created_by: string;
  note?: string | null;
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
  return Number.isFinite(num)
    ? num.toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
    : '0';
}
function bahtText(numInput: unknown): string {
  const num = Number(numInput);
  if (!Number.isFinite(num) || num <= 0) return 'ศูนย์บาทถ้วน';
  const digits = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const units = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];
  const [intPart, decPart] = num.toFixed(2).split('.');

  const convertGroup = (str: string) => {
    let res = '';
    const len = str.length;
    for (let i = 0; i < len; i++) {
      const n = Number(str[i]);
      const pos = len - i - 1;
      if (n === 0) continue;
      if (pos === 1 && n === 1) res += 'สิบ';
      else if (pos === 1 && n === 2) res += 'ยี่สิบ';
      else if (pos === 0 && n === 1 && len > 1) res += 'เอ็ด';
      else res += digits[n] + units[pos];
    }
    return res;
  };

  let intText = '';
  if (intPart === '0') {
    intText = 'ศูนย์';
  } else {
    const groups: string[] = [];
    for (let i = intPart.length; i > 0; i -= 6) {
      groups.unshift(intPart.slice(Math.max(0, i - 6), i));
    }
    intText = groups.map(convertGroup).join('ล้าน');
  }

  if (!decPart || decPart === '00') {
    return `${intText}บาทถ้วน`;
  }
  return `${intText}บาท${convertGroup(decPart)}สตางค์`;
}
interface CrmLeadItem {
  id: string;
  customer_code: string;
  contact_date: string;
  contact_channel: string;
  customer_name: string;
  customer_phone: string;
  interested_car: string;
  budget: number;
   lead_status: 'new' | 'following' | 'appointment' | 'waiting_finance' | 'considering' | 'closed' | 'not_interested';

  sales_person: string;
  next_followup_date: string | null;
  note: string;
  purchased_count: number;
  total_purchased: number;
  outstanding_balance: number;
  created_at?: string;
}

export default function OfficeManagementPage() {
  const [currentUser, setCurrentUser] = useState<StaffAccount | null>(null);
  const [passInput, setPassInput] = useState('');
    const [showPass, setShowPass] = useState(false);

  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<'profit' | 'crm' | 'sales_summary' | 'crm_leads' | 'expenses' | 'vat' | 'quotation'>('crm');

  
  const [isLoading, setIsLoading] = useState(false);

  const [cars, setCars] = useState<CarProfitItem[]>([]);
  const [deals, setDeals] = useState<SalesDeal[]>([]);
  const [expenses, setExpenses] = useState<OfficeExpense[]>([]);
  const [documents, setDocuments] = useState<OfficeDocument[]>([]);
  const [printDoc, setPrintDoc] = useState<(OfficeDocument & Record<string, any>) | null>(null);

const [crmLeads, setCrmLeads] = useState<CrmLeadItem[]>([]);
const [leadSearch, setLeadSearch] = useState('');
const [leadStatusFilter, setLeadStatusFilter] = useState('all');
const [leadChannelFilter, setLeadChannelFilter] = useState('all');
const [newLeadChannel, setNewLeadChannel] = useState('Facebook');
const [newLeadName, setNewLeadName] = useState('');
const [newLeadPhone, setNewLeadPhone] = useState('');
const [newLeadCar, setNewLeadCar] = useState('');
const [newLeadBudget, setNewLeadBudget] = useState('');
const [newLeadStatus, setNewLeadStatus] = useState<CrmLeadItem['lead_status']>('new');
const [newLeadSales, setNewLeadSales] = useState('');
const [newLeadNextDate, setNewLeadNextDate] = useState('');
const [newLeadNote, setNewLeadNote] = useState('');
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [editLeadData, setEditLeadData] = useState({
    contact_channel: 'Facebook',
    customer_name: '',
    customer_phone: '',
    interested_car: '',
    budget: '',
    sales_person: '',
    note: '',
  });

  const [profitCarCodeInput, setProfitCarCodeInput] = useState('');
  const [selectedProfitCarId, setSelectedProfitCarId] = useState<string>('');
  const [costInput, setCostInput] = useState('');
  const [actualSoldInput, setActualSoldInput] = useState('');
  const [profitSaveNotice, setProfitSaveNotice] = useState('');
    const [stockSearch, setStockSearch] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'available' | 'reserved' | 'sold'>('all');
  const [viewingDocsCar, setViewingDocsCar] = useState<CarProfitItem | null>(null);


  const [dealCarCode, setDealCarCode] = useState('');
  const [dealCarTitle, setDealCarTitle] = useState('');
  const [dealPrice, setDealPrice] = useState('');
  const [dealDown, setDealDown] = useState('');
  const [dealBank, setDealBank] = useState(FINANCE_BANKS[0]);
  const [dealCustomerName, setDealCustomerName] = useState('');
  const [dealCustomerPhone, setDealCustomerPhone] = useState('');
  const [dealSalesPerson, setDealSalesPerson] = useState('แบงค์');
  const [dealNote, setDealNote] = useState('');
  const [dealChannel, setDealChannel] = useState('Facebook');
  const [dealBookingFee, setDealBookingFee] = useState('');
  const [dealBookingStatus, setDealBookingStatus] = useState('รับจองแล้ว');
  const [dealFinanceAmount, setDealFinanceAmount] = useState('');
  const [dealSubDown, setDealSubDown] = useState('');
  const [dealFinanceCom, setDealFinanceCom] = useState('');
    const [dealTransferFee, setDealTransferFee] = useState('');

    const [dealBookingDate, setDealBookingDate] = useState(() => new Date().toISOString().split('T')[0]);


  const [dealFilter, setDealFilter] = useState<'all' | DealStatus>('all');
    const [editingDealId, setEditingDealId] = useState<string | null>(null);
      const [dealSearch, setDealSearch] = useState('');
  const [expandedDealIds, setExpandedDealIds] = useState<Record<string, boolean>>({});

  const [editDealData, setEditDealData] = useState({
    car_code: '',
    car_title: '',
    customer_name: '',
    customer_phone: '',
    sales_person: 'แบงค์',
    contact_channel: 'Facebook',
    finance_bank: FINANCE_BANKS[0],
    selling_price: '',
    down_payment: '',
    booking_fee: '',
    finance_amount: '',
    sub_down: '',
    finance_com: '',
    delivery_date: '',
        delivery_mileage: '',

    note: '',
  });

  function handleStartEditDeal(deal: SalesDeal) {
    setEditingDealId(deal.id);
    setEditDealData({
      car_code: deal.car_code || '',
      car_title: deal.car_title || '',
      customer_name: deal.customer_name || '',
      customer_phone: deal.customer_phone === '-' ? '' : deal.customer_phone || '',
      sales_person: deal.sales_person || 'แบงค์',
      contact_channel: deal.contact_channel || 'Facebook',
      finance_bank: deal.finance_bank || FINANCE_BANKS[0],
      selling_price: deal.selling_price ? String(deal.selling_price) : '',
      down_payment: deal.down_payment ? String(deal.down_payment) : '',
      booking_fee: deal.booking_fee ? String(deal.booking_fee) : '',
      finance_amount: deal.finance_amount ? String(deal.finance_amount) : '',
      sub_down: deal.sub_down ? String(deal.sub_down) : '',
      finance_com: deal.finance_com ? String(deal.finance_com) : '',
      delivery_date: deal.delivery_date || '',
            delivery_mileage: deal.delivery_mileage ? String(deal.delivery_mileage) : '',

      note: deal.note || '',
    });
  }

  async function handleSaveEditedDeal(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !editingDealId || !editDealData.car_title.trim() || !editDealData.customer_name.trim()) return;

    const cleanCode = editDealData.car_code.trim().toUpperCase() || null;
    const sellPriceNum = Number(editDealData.selling_price) || 0;
    const targetDeal = deals.find((d) => d.id === editingDealId);

    const updatedFields = {
      car_code: cleanCode,
      car_title: editDealData.car_title.trim(),
      customer_name: editDealData.customer_name.trim(),
      customer_phone: editDealData.customer_phone.trim() || '-',
      sales_person: editDealData.sales_person,
      contact_channel: editDealData.contact_channel || 'Facebook',
      finance_bank: editDealData.finance_bank,
      selling_price: sellPriceNum,
      down_payment: Number(editDealData.down_payment) || 0,
      booking_fee: Number(editDealData.booking_fee) || 0,
      finance_amount: Number(editDealData.finance_amount) || 0,
      sub_down: Number(editDealData.sub_down) || 0,
      finance_com: Number(editDealData.finance_com) || 0,
      delivery_date: editDealData.delivery_date.trim() || null,
            delivery_mileage: editDealData.delivery_mileage ? Number(editDealData.delivery_mileage) : null,

      note: editDealData.note.trim() || null,
    };

    const { error } = await supabase.from('sales_deals').update(updatedFields).eq('id', editingDealId);
    if (error) {
      alert(`บันทึกการแก้ไขไม่สำเร็จ: ${error.message}`);
      return;
    }

    setDeals((prev) =>
      prev.map((d) => (d.id === editingDealId ? { ...d, ...updatedFields } : d))
    );

    if (cleanCode && targetDeal?.deal_status === 'delivered' && sellPriceNum > 0) {
      await syncCarStockByDealStatus(cleanCode, 'delivered', sellPriceNum);
    }

    setEditingDealId(null);
  }

  const [customerSearch, setCustomerSearch] = useState('');
  const [salesPersonFilter, setSalesPersonFilter] = useState('all');
const [salesMonthFilter, setSalesMonthFilter] = useState('all');
  const [salesYearFilter, setSalesYearFilter] = useState('all');
  const [salesPeriodFilter, setSalesPeriodFilter] = useState('all');
  const [comparePrevPeriod, setComparePrevPeriod] = useState(true);


  const [expCarCode, setExpCarCode] = useState('');
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState('');
  const [expFilter, setExpFilter] = useState<'all' | ExpenseApproval>('all');

  // === ระบบจัดการรหัสผ่านพนักงาน (เชื่อมตาราง office_users) ===
  interface OfficeUserRow {
    id: string;
    name: string;
    passcode: string;
    role: string;
  }

  const [officeUsers, setOfficeUsers] = useState<OfficeUserRow[]>([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPass, setNewStaffPass] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<UserRole>('staff');
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editStaffName, setEditStaffName] = useState('');
  const [editStaffPass, setEditStaffPass] = useState('');
  const [editStaffRole, setEditStaffRole] = useState<UserRole>('staff');

  const [vatCarCode, setVatCarCode] = useState('');
  const [vatCarTitle, setVatCarTitle] = useState('');
  const [vatCustomerName, setVatCustomerName] = useState('');
  const [vatTaxId, setVatTaxId] = useState('');
  const [vatAddress, setVatAddress] = useState('');
  const [vatPhone, setVatPhone] = useState('');
  const [vatGrandTotal, setVatGrandTotal] = useState('');
  const [vatMode, setVatMode] = useState<'included' | 'excluded'>('included');
  const [vatNote, setVatNote] = useState('');

  const [qtCarCode, setQtCarCode] = useState('');
  const [qtCarTitle, setQtCarTitle] = useState('');
  const [qtCustomerName, setQtCustomerName] = useState('');
  const [qtPhone, setQtPhone] = useState('');
  const [qtBank, setQtBank] = useState(FINANCE_BANKS[0]);
  const [qtPrice, setQtPrice] = useState('');
  const [qtDown, setQtDown] = useState('');
  const [qtMonths, setQtMonths] = useState('60');
  const [qtMonthly, setQtMonthly] = useState('');
  const [qtNote, setQtNote] = useState('');
  const [qtCustomerTaxId, setQtCustomerTaxId] = useState('');
  const [qtCustomerAddress, setQtCustomerAddress] = useState('');
  const [qtBookingDeposit, setQtBookingDeposit] = useState('10000');
    const [qtPurchaseType, setQtPurchaseType] = useState<'finance' | 'cash_no_vat' | 'cash_vat'>('finance');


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

   // สิทธิ์จัดการรหัสผ่าน: เฉพาะเจ้าของและผู้ดูแล (role === 'owner')
  const canManageUsers = currentUser?.role === 'owner';

  useEffect(() => {
    if (currentUser) {
      loadOfficeData();
      fetchOfficeUsers(); // ดึงรายชื่อและรหัสผ่านทั้งหมดทันทีที่ล็อกอิน
    }
  }, [currentUser]);

  // รีเฟรชข้อมูลล่าสุดทุกครั้งที่กดเปิดหน้าต่างจัดการรหัสผ่าน
  useEffect(() => {
    if (showUserModal) {
      fetchOfficeUsers();
    }
  }, [showUserModal]);

  async function loadOfficeData() {
    if (!supabase) return;
    setIsLoading(true);
    try {
      const [carsRes, dealsRes, expRes, docsRes, leadsRes] = await Promise.all([
        supabase.from('cars').select('*').order('created_at', { ascending: false }),
        supabase.from('sales_deals').select('*').order('created_at', { ascending: false }),
        supabase.from('office_expenses').select('*').order('created_at', { ascending: false }),
        supabase.from('office_documents').select('*').order('created_at', { ascending: false }),
        supabase.from('crm_leads').select('*').order('customer_code', { ascending: true }),
      ]);
      if (Array.isArray(carsRes.data)) setCars(carsRes.data as CarProfitItem[]);
      if (Array.isArray(dealsRes.data)) setDeals(dealsRes.data as SalesDeal[]);
      if (Array.isArray(expRes.data)) setExpenses(expRes.data as OfficeExpense[]);
      if (Array.isArray(docsRes.data)) setDocuments(docsRes.data as OfficeDocument[]);
      if (Array.isArray(leadsRes.data)) setCrmLeads(leadsRes.data as CrmLeadItem[]);
    } finally {
      setIsLoading(false);
    }
  }

  async function fetchOfficeUsers() {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('office_users')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('โหลดรายชื่อพนักงานไม่สำเร็จ:', error.message);
      return;
    }

    const dbUsers: OfficeUserRow[] = Array.isArray(data) ? (data as OfficeUserRow[]) : [];

    // ดึงรหัสหลักจาก OFFICE_ACCOUNTS ที่ยังไม่มีในตาราง office_users มาแสดงรวมด้วย
    const existingPasscodes = new Set(dbUsers.map((u) => u.passcode));
    const fallbackUsers: OfficeUserRow[] = Object.entries(OFFICE_ACCOUNTS)
      .filter(([code]) => !existingPasscodes.has(code))
      .map(([code, acc]) => ({
        id: `fallback_${code}`,
        name: `${acc.name} (รหัสหลักในโค้ด)`,
        passcode: code,
        role: acc.role,
      }));

    setOfficeUsers([...dbUsers, ...fallbackUsers]);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const code = passInput.trim();
    if (!code) return;

    // 1. ค้นหารหัสผ่านจากตาราง office_users ใน Supabase ก่อน
    let matchedAccount: StaffAccount | null = null;
    if (supabase) {
      const { data } = await supabase
        .from('office_users')
        .select('*')
        .eq('passcode', code)
        .maybeSingle();

      if (data) {
        const isOwner = data.role === 'admin' || data.role === 'owner';
        matchedAccount = {
          name: data.name,
          role: isOwner ? 'owner' : 'staff',
          roleLabel: isOwner ? 'ผู้บริหาร (เห็นต้นทุน-กำไร)' : 'ฝ่ายขาย / สำนักงาน',
        };
      }
    }

    // 2. สำรองเผื่อใช้รหัสเดิมที่เคยตั้งไว้ในโค้ด
    if (!matchedAccount && OFFICE_ACCOUNTS[code]) {
      matchedAccount = OFFICE_ACCOUNTS[code];
    }

    if (!matchedAccount) {
      setLoginError('รหัสผ่านพนักงานไม่ถูกต้อง กรุณาลองใหม่');
      return;
    }

    setCurrentUser(matchedAccount);
    setPassInput('');
    setLoginError('');
    setActiveTab(matchedAccount.role === 'owner' ? 'profit' : 'crm');
    if (matchedAccount.role !== 'owner') setDealSalesPerson(matchedAccount.name);
    try {
      window.sessionStorage.setItem(OFFICE_SESSION_KEY, JSON.stringify(matchedAccount));
    } catch {}
  }

  async function handleAddOfficeUser(e: React.FormEvent) {
    e.preventDefault();
    if (!canManageUsers) {
      alert('เฉพาะเจ้าของและผู้ดูแลเท่านั้นที่มีสิทธิ์เพิ่มพนักงาน');
      return;
    }
    if (!supabase || !newStaffName.trim() || !newStaffPass.trim()) return;
    const { error } = await supabase.from('office_users').insert({
      name: newStaffName.trim(),
      passcode: newStaffPass.trim(),
      role: newStaffRole,
    });
    if (error) {
      alert('รหัสผ่านนี้ซ้ำกับคนอื่นในระบบ กรุณาตั้งรหัสใหม่');
      return;
    }
    setNewStaffName('');
    setNewStaffPass('');
    setNewStaffRole('staff');
    await fetchOfficeUsers();
  }

  async function handleSaveEditOfficeUser(id: string) {
    if (!canManageUsers) {
      alert('เฉพาะเจ้าของและผู้ดูแลเท่านั้นที่มีสิทธิ์แก้ไขรหัสผ่าน');
      return;
    }
    if (!supabase || !editStaffName.trim() || !editStaffPass.trim()) return;
    const { error } = await supabase
      .from('office_users')
      .update({
        name: editStaffName.trim(),
        passcode: editStaffPass.trim(),
        role: editStaffRole,
      })
      .eq('id', id);
    if (error) {
      alert('ไม่สามารถบันทึกได้ (รหัสผ่านอาจซ้ำกับคนอื่น)');
      return;
    }
    setEditingStaffId(null);
    await fetchOfficeUsers();
  }

  async function handleDeleteOfficeUser(id: string, name: string) {
    if (!canManageUsers) {
      alert('เฉพาะเจ้าของและผู้ดูแลเท่านั้นที่มีสิทธิ์ลบพนักงาน');
      return;
    }
    if (!supabase || !window.confirm(`ยืนยันลบรหัสผ่านของ "${name}" ใช่หรือไม่?`)) return;
    await supabase.from('office_users').delete().eq('id', id);
    await fetchOfficeUsers();
  }


  const getNextCustomerCode = () => {
    const maxNum = crmLeads.reduce((max, item) => {
      const m = String(item.customer_code || '').match(/(\d+)/);
      const n = m ? Number(m[1]) : 0;
      return n > max ? n : max;
    }, 0);
    return `CU${String(maxNum + 1).padStart(4, '0')}`;
  };

  async function handleAddCrmLead(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !newLeadName.trim()) return;
    const nextCode = getNextCustomerCode();
    const { data, error } = await supabase
      .from('crm_leads')
      .insert({
        customer_code: nextCode,
        contact_date: new Date().toISOString().slice(0, 10),
        contact_channel: newLeadChannel || 'Facebook',
        customer_name: newLeadName.trim(),
        customer_phone: newLeadPhone.trim(),
        interested_car: newLeadCar.trim(),
        budget: Number(newLeadBudget) || 0,
        lead_status: newLeadStatus,
        sales_person: newLeadSales.trim() || currentUser?.name || '',
        next_followup_date: newLeadNextDate || null,
        note: newLeadNote.trim(),
        purchased_count: newLeadStatus === 'closed' ? 1 : 0,
        total_purchased: newLeadStatus === 'closed' ? Number(newLeadBudget) || 0 : 0,
        outstanding_balance: 0,
      })
      .select()
      .single();

    if (!error && data) {
      setCrmLeads((prev) => [...prev, data as CrmLeadItem]);
      setNewLeadName('');
      setNewLeadPhone('');
      setNewLeadCar('');
      setNewLeadBudget('');
      setNewLeadStatus('new');
      setNewLeadNextDate('');
      setNewLeadNote('');
    }
  }

  async function handleUpdateLeadField(id: string, patch: Partial<CrmLeadItem>) {
    if (!supabase) return;
    const { error } = await supabase.from('crm_leads').update(patch).eq('id', id);
    if (!error) {
      setCrmLeads((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    }
  }

  async function handleDeleteLead(id: string) {
    if (!supabase || !window.confirm('ต้องการลบข้อมูลลูกค้ารายนี้ใช่หรือไม่?')) return;
    const { error } = await supabase.from('crm_leads').delete().eq('id', id);
    if (!error) {
      setCrmLeads((prev) => prev.filter((item) => item.id !== id));
    }
  }
  async function handleSendLeadToDeal(lead: CrmLeadItem) {
    await handleUpdateLeadField(lead.id, {
      lead_status: 'closed',
      purchased_count: Math.max(1, Number(lead.purchased_count) || 1),
      total_purchased: Number(lead.total_purchased) || Number(lead.budget) || 0,
    });

    setDealCustomerName(lead.customer_name || '');
    setDealCustomerPhone(lead.customer_phone || '');
    if (lead.sales_person) setDealSalesPerson(lead.sales_person);
    const channelNote = `[ช่องทาง: ${lead.contact_channel || 'Facebook'}]${
      lead.interested_car ? ` สนใจ: ${lead.interested_car}` : ''
    }${lead.note ? ` • ${lead.note}` : ''}`;
    setDealNote(channelNote);
    setDealChannel(lead.contact_channel || 'Facebook');

    setActiveTab('crm');
  }

  function handleLogout() {
    setCurrentUser(null);
    try {
      window.sessionStorage.removeItem(OFFICE_SESSION_KEY);
    } catch {}
  }

  function handleSelectProfitCarByCode(code: string) {
    setProfitCarCodeInput(code);
    const matched = cars.find(
      (c) => c.car_code && c.car_code.toLowerCase() === code.trim().toLowerCase()
    );
    if (matched) {
      setSelectedProfitCarId(matched.id);
      setCostInput(matched.cost_price ? String(matched.cost_price) : '0');
      setActualSoldInput(
        matched.actual_sold_price
          ? String(matched.actual_sold_price)
          : matched.price
          ? String(matched.price)
          : '0'
      );
    } else {
      setSelectedProfitCarId('');
    }
  }

  async function handleSaveProfitCar(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !selectedProfitCarId) return;
    const costVal = Number(costInput) || 0;
    const soldVal = Number(actualSoldInput) || 0;
    setCars((prev) =>
      prev.map((c) =>
        c.id === selectedProfitCarId
          ? { ...c, cost_price: costVal, actual_sold_price: soldVal }
          : c
      )
    );
    await supabase
      .from('cars')
      .update({ cost_price: costVal, actual_sold_price: soldVal })
      .eq('id', selectedProfitCarId);
    setProfitSaveNotice('บันทึกต้นทุนและราคาขายจริงเรียบร้อยแล้ว!');
    setTimeout(() => setProfitSaveNotice(''), 2500);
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

   async function syncCarStockByDealStatus(
    carCode: string | null | undefined,
    status: DealStatus,
    soldPrice?: number
  ) {
    if (!supabase || !carCode) return;
    const cleanCode = carCode.trim().toUpperCase();
    if (!cleanCode) return;

    if (status === 'booked' || status === 'submitted_finance' || status === 'approved') {
      await supabase.from('cars').update({ status: 'reserved' }).eq('car_code', cleanCode);
      setCars((prev) =>
        prev.map((c) =>
          c.car_code?.trim().toUpperCase() === cleanCode ? { ...c, status: 'reserved' } : c
        )
      );
    } else if (status === 'delivered') {
      const updateObj: Record<string, unknown> = { status: 'sold' };
      if (soldPrice && soldPrice > 0) updateObj.actual_sold_price = soldPrice;
      await supabase.from('cars').update(updateObj).eq('car_code', cleanCode);
      setCars((prev) =>
        prev.map((c) =>
          c.car_code?.trim().toUpperCase() === cleanCode
            ? {
                ...c,
                status: 'sold',
                actual_sold_price: soldPrice && soldPrice > 0 ? soldPrice : c.actual_sold_price,
              }
            : c
        )
      );
    } else if (status === 'cancelled') {
      await supabase.from('cars').update({ status: 'available' }).eq('car_code', cleanCode);
      setCars((prev) =>
        prev.map((c) =>
          c.car_code?.trim().toUpperCase() === cleanCode ? { ...c, status: 'available' } : c
        )
      );
    }
  }

  async function handleAddDeal(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !dealCarTitle.trim() || !dealCustomerName.trim()) return;
    const cleanCode = dealCarCode.trim().toUpperCase() || null;
    const sellPriceNum = Number(dealPrice) || 0;
    const { data } = await supabase
      .from('sales_deals')
      .insert({
        car_code: cleanCode,
        car_title: dealCarTitle.trim(),
        selling_price: sellPriceNum,
        down_payment: Number(dealDown) || 0,
        booking_fee: Number(dealBookingFee) || 0,
        booking_status: dealBookingStatus || 'รับจองแล้ว',
        finance_amount: Number(dealFinanceAmount) || 0,
        sub_down: Number(dealSubDown) || 0,
        finance_com: Number(dealFinanceCom) || 0,
              transfer_fee: Number(dealTransferFee) || 0,

        finance_bank: dealBank,
        customer_name: dealCustomerName.trim(),
        customer_phone: dealCustomerPhone.trim() || '-',
        sales_person: dealSalesPerson,
        contact_channel: dealChannel || 'Facebook',
        deal_status: 'booked',
        note: dealNote.trim() || null,
                created_at: dealBookingDate ? new Date(dealBookingDate).toISOString() : new Date().toISOString(),

      })
      .select()
      .single();
    if (data) {
      setDeals((prev) => [data as SalesDeal, ...prev]);
      await syncCarStockByDealStatus(cleanCode, 'booked');
      setDealCarCode('');
      setDealCarTitle('');
      setDealPrice('');
      setDealDown('');
      setDealBookingFee('');
      setDealBookingStatus('รับจองแล้ว');
      setDealFinanceAmount('');
      setDealSubDown('');
      setDealFinanceCom('');
      setDealTransferFee('');

      setDealCustomerName('');
      setDealCustomerPhone('');
      setDealNote('');
      setDealChannel('Facebook');
            setDealBookingDate(new Date().toISOString().split('T')[0]);

    }
  }

  async function handleUpdateDealStatus(id: string, status: DealStatus) {
    const targetDeal = deals.find((d) => d.id === id);
    const updatePayload: Record<string, unknown> = { deal_status: status };

        if (status === 'delivered') {
      const defaultDate = targetDeal?.delivery_date || new Date().toISOString().split('T')[0];
      const inputDate = window.prompt('ระบุวันที่ส่งมอบรถจริง (ปี ค.ศ.-เดือน-วัน เช่น 2026-12-24):', defaultDate);
      if (inputDate === null) return;
      updatePayload.delivery_date = inputDate.trim() || defaultDate;

      const defaultMileage = targetDeal?.delivery_mileage ? String(targetDeal.delivery_mileage) : '';
      const inputMileage = window.prompt('ระบุเลขไมล์วันปล่อยรถ (กม. เช่น 45200 — เว้นว่างได้):', defaultMileage);
      if (inputMileage !== null && inputMileage.trim() !== '') {
        updatePayload.delivery_mileage = Number(inputMileage.replace(/,/g, '').trim()) || null;
      }
    }

    setDeals((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              deal_status: status,
              delivery_date: (updatePayload.delivery_date as string) ?? d.delivery_date,
              delivery_mileage:
                updatePayload.delivery_mileage !== undefined
                  ? (updatePayload.delivery_mileage as number | null)
                  : d.delivery_mileage,
            }
          : d
      )
    );

    if (supabase) {
      await supabase.from('sales_deals').update(updatePayload).eq('id', id);
    }
    if (targetDeal?.car_code) {
      await syncCarStockByDealStatus(
        targetDeal.car_code,
        status,
        Number(targetDeal.selling_price) || 0
      );
    }
  }

  async function handleUpdateDealBookingStatus(id: string, bookingStatus: string) {
    setDeals((prev) =>
      prev.map((d) => (d.id === id ? { ...d, booking_status: bookingStatus } : d))
    );
    if (supabase) {
      await supabase.from('sales_deals').update({ booking_status: bookingStatus }).eq('id', id);
    }
  }
  async function handleToggleDealChecklist(
    id: string,
    field: 'is_transferred' | 'is_finance_paid' | 'is_com_paid',
    currentVal: boolean
  ) {
    const nextVal = !currentVal;
    setDeals((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: nextVal } : d))
    );
    if (supabase) {
      await supabase.from('sales_deals').update({ [field]: nextVal }).eq('id', id);
    }
  }
  function handleSendDealToQuotation(deal: SalesDeal) {
    setQtCarCode(deal.car_code || '');
    setQtCarTitle(deal.car_title || '');
    setQtCustomerName(deal.customer_name || '');
    setQtPhone(deal.customer_phone && deal.customer_phone !== '-' ? deal.customer_phone : '');
    if (deal.finance_bank) setQtBank(deal.finance_bank);
    setQtPrice(deal.selling_price ? String(deal.selling_price) : '');
    setQtDown(deal.down_payment ? String(deal.down_payment) : '');
    if (deal.booking_fee && Number(deal.booking_fee) > 0) {
      setQtBookingDeposit(String(deal.booking_fee));
    }
    setQtPurchaseType(deal.finance_bank === 'ซื้อเงินสด (Cash)' ? 'cash_no_vat' : 'finance');
    setActiveTab('quotation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSendDealToVat(deal: SalesDeal) {
    setVatCarCode(deal.car_code || '');
    setVatCarTitle(deal.car_title || '');
    setVatCustomerName(deal.customer_name || '');
    setVatPhone(deal.customer_phone && deal.customer_phone !== '-' ? deal.customer_phone : '');
    setVatGrandTotal(deal.selling_price ? String(deal.selling_price) : '');
    setVatMode('included');
    setActiveTab('vat');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

    function handleSelectCarForVat(code: string) {
    setVatCarCode(code);
    const matched = cars.find(
      (c) => c.car_code && c.car_code.toLowerCase() === code.trim().toLowerCase()
    );
    if (matched) {
            const regText = matched.registration_year ? ` (จดทะเบียนปี ${matched.registration_year})` : '';
      setVatCarTitle(`${matched.brand} ${matched.model} ปี ${matched.year}${regText} (ทะเบียน ${matched.plate})`);

      const targetPrice = matched.actual_sold_price || matched.price;
      if (targetPrice) setVatGrandTotal(String(targetPrice));
    }
  }

  async function handleCreateVatDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !currentUser || !vatCarTitle.trim() || !vatCustomerName.trim()) return;
    const inputAmt = Number(vatGrandTotal) || 0;
    const total = vatMode === 'included' ? inputAmt : Number((inputAmt * 1.07).toFixed(2));
    const subtotal = vatMode === 'included' ? Number((total / 1.07).toFixed(2)) : inputAmt;
    const vatAmt = Number((total - subtotal).toFixed(2));
    const docNum = `VAT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data } = await supabase
      .from('office_documents')
      .insert({
        doc_type: 'vat',
        doc_number: docNum,
        doc_date: new Date().toISOString().split('T')[0],
        car_code: vatCarCode.trim().toUpperCase() || null,
        car_title: vatCarTitle.trim(),
        customer_name: vatCustomerName.trim(),
        customer_tax_id: vatTaxId.trim() || null,
        customer_address: vatAddress.trim() || null,
        customer_phone: vatPhone.trim() || null,
        subtotal_amount: subtotal,
        vat_amount: vatAmt,
        grand_total: total,
        created_by: currentUser.name,
        note: vatNote.trim() || null,
      })
      .select()
      .single();
    if (data) {
      const created = data as OfficeDocument;
      setDocuments((prev) => [created, ...prev]);
      setPrintDoc(created);
    }
  }

  function handleSelectCarForQt(code: string) {
    setQtCarCode(code);
    const matched = cars.find(
      (c) => c.car_code && c.car_code.toLowerCase() === code.trim().toLowerCase()
    );
    if (matched) {
           const regText = matched.registration_year ? ` (จดทะเบียนปี ${matched.registration_year})` : '';
      setQtCarTitle(`${matched.brand} ${matched.model} ปี ${matched.year}${regText}`);


      if (matched.price) setQtPrice(String(matched.price));
    }
  }

     async function handleCreateQuotation(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !currentUser || !qtCarTitle.trim()) return;
    const priceNum = Number(qtPrice) || 0;
    const downNum = Number(qtDown) || 0;
    const depositNum = Number(qtBookingDeposit) || 0;
    const docNum = `QT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const isCashVat = qtPurchaseType === 'cash_vat';
    const isCashNoVat = qtPurchaseType === 'cash_no_vat';
    const isFinance = qtPurchaseType === 'finance';

    const subtotalVal = isCashVat
      ? Number((priceNum / 1.07).toFixed(2))
      : isFinance
      ? Math.max(0, priceNum - downNum)
      : priceNum;
    const vatVal = isCashVat ? Number((priceNum - subtotalVal).toFixed(2)) : 0;

    const purchaseLabel = isCashVat
      ? 'ซื้อเงินสด (มี VAT 7%)'
      : isCashNoVat
      ? 'ซื้อเงินสด (ไม่มี VAT)'
      : `จัดไฟแนนซ์ (${qtBank})`;

    const { data } = await supabase
      .from('office_documents')
      .insert({
        doc_type: 'quotation',
        doc_number: docNum,
        doc_date: new Date().toISOString().split('T')[0],
        car_code: qtCarCode.trim().toUpperCase() || null,
        car_title: qtCarTitle.trim(),
        customer_name: qtCustomerName.trim(),
        customer_tax_id: qtCustomerTaxId.trim() || null,
        customer_address: qtCustomerAddress.trim() || null,
        customer_phone: qtPhone.trim() || null,
        finance_bank: purchaseLabel,
        down_payment: depositNum,
        installment_months: isFinance ? Number(qtMonths) || 60 : 0,
        monthly_installment: isFinance ? Number(qtMonthly) || 0 : 0,
        subtotal_amount: subtotalVal,
        vat_amount: vatVal,
        grand_total: priceNum,
        created_by: currentUser.name,
        note: qtNote.trim() || null,
      })
      .select()
      .single();

    if (data) {
      const created = data as OfficeDocument;
      setDocuments((prev) => [created, ...prev]);
      setPrintDoc(created);
    }
  }


  async function handleDeleteDocument(id: string) {
    if (!window.confirm('ยืนยันลบเอกสารนี้ใช่หรือไม่?')) return;
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    if (supabase) await supabase.from('office_documents').delete().eq('id', id);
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

  const selectedProfitCar = useMemo(
    () => cars.find((c) => c.id === selectedProfitCarId) || null,
    [cars, selectedProfitCarId]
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
            <h1 className="text-2xl font-extrabold text-slate-950">ระบบสำนักงาน มธุรส รถมือสอง</h1>
            <p className="text-xs text-slate-500">กรุณากรอกรหัสผ่านพนักงานหรือผู้บริหาร</p>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">รหัสผ่านเข้าสำนักงาน (Passcode)</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="กรอกรหัสผ่านของคุณ..."
                required
                autoFocus
                className="w-full pl-4 pr-16 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-purple-700"
              />
              <button
                type="button"
                onClick={() => setShowPass((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-purple-800 hover:text-purple-950 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 cursor-pointer"
              >
                {showPass ? 'ซ่อน' : 'ดูรหัส'}
              </button>
            </div>
            {loginError && <p className="text-xs font-bold text-rose-600">{loginError}</p>}
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-extrabold text-sm cursor-pointer"
          >
            เข้าสู่ระบบสำนักงาน
          </button>
          <div className="text-center">
            <Link href="/" className="text-xs font-semibold text-purple-800 hover:underline">
              ← กลับหน้าสต๊อกรถหน้าร้าน
            </Link>
          </div>
        </form>
      </div>
    );
  }

    return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col lg:flex-row">
            {printDoc && (
                      <>
          <style>{`
            @media print {
              @page {
                size: A4 portrait;
                margin: 0mm;
              }
              body {
                margin: 0;
                -webkit-print-color-adjust: exact;
              }
            }
          `}</style>

        <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center p-4 py-6 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-10 shadow-2xl space-y-5 relative overflow-hidden print:shadow-none print:rounded-none print:max-w-full print:p-6">
            <div className="hidden sm:block print:block absolute top-0 right-0 w-36 h-20 bg-purple-900 rounded-bl-[60px] pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between border-b pb-3 print:hidden">
              <span className="text-xs font-extrabold text-purple-900">
                ตัวอย่างเอกสาร ({printDoc.doc_number})
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  พิมพ์ / บันทึกเป็น PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPrintDoc(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            
            </div>
            {(printDoc.doc_type as string) === 'crm_report' ? (

  <div className="relative z-10 space-y-4 text-xs text-slate-800">
    <div className="flex justify-between items-center border-b-2 border-purple-900 pb-3">
      <div>
        <h2 className="text-lg font-extrabold text-purple-950">รายงานลูกค้าและการติดตาม (CRM)</h2>
        <p className="text-slate-500">บริษัท พี.เอ็ม.เอส ออโต้ เซ็นเตอร์ จำกัด (มธุรส รถมือสอง)</p>
      </div>
      <p className="text-slate-600">วันที่พิมพ์: <strong>{printDoc.doc_date}</strong></p>
    </div>

    <table className="w-full border-collapse text-[11px]">
      <thead>
        <tr className="bg-purple-950 text-white text-left">
          <th className="p-2 border">รหัส</th>
          <th className="p-2 border">ช่องทาง</th>
          <th className="p-2 border">ชื่อลูกค้า / เบอร์โทร</th>
          <th className="p-2 border">รุ่นรถที่สนใจ</th>
          <th className="p-2 border">สถานะ</th>
          <th className="p-2 border">ผู้ดูแล</th>
          <th className="p-2 border">หมายเหตุ</th>
        </tr>
      </thead>
      <tbody>
        {(printDoc.crm_leads || []).map((lead: any) => (
          <tr key={lead.id} className="border-b">
            <td className="p-1.5 border font-bold">{lead.customer_code}</td>
            <td className="p-1.5 border">{lead.contact_channel || '-'}</td>
            <td className="p-1.5 border">
              <div className="font-bold">{lead.customer_name}</div>
              <div className="text-[10px] text-slate-500">{lead.customer_phone}</div>
            </td>
            <td className="p-1.5 border">{lead.interested_car || '-'}</td>
            <td className="p-1.5 border font-bold">{lead.lead_status}</td>
            <td className="p-1.5 border">{lead.sales_person || '-'}</td>
            <td className="p-1.5 border">{lead.note || '-'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
  ) : (printDoc.doc_type as string) === 'stock_report' ? (
  <div className="relative z-10 space-y-4 text-xs text-slate-800">
    <div className="flex justify-between items-center border-b-2 border-purple-900 pb-3">
      <div>
        <h2 className="text-lg font-extrabold text-purple-950">รายงานสต๊อกรถยนต์ & ต้นทุน-กำไร</h2>
        <p className="text-slate-500">บริษัท พี.เอ็ม.เอส ออโต้ เซ็นเตอร์ จำกัด (มธุรส รถมือสอง)</p>
      </div>
      <div className="text-right text-slate-600">
        <p>วันที่พิมพ์: <strong>{printDoc.doc_date}</strong></p>
        <p>จำนวน: <strong>{printDoc.stock_cars?.length || 0} คัน</strong></p>
      </div>
    </div>

    <table className="w-full border-collapse text-[11px]">
      <thead>
        <tr className="bg-purple-950 text-white text-left">
          <th className="p-2 border">รหัส / รุ่นรถยนต์</th>
          <th className="p-2 border text-center">สถานะ</th>
          <th className="p-2 border text-right">ราคาตั้งขาย</th>
          <th className="p-2 border text-right">ราคาขายจริง</th>
          {printDoc.is_owner && (
            <>
              <th className="p-2 border text-right">ทุนรับเข้า</th>
              <th className="p-2 border text-right">ค่าเก็บงาน</th>
              <th className="p-2 border text-right">กำไรสุทธิ</th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {(printDoc.stock_cars || []).map((c: any) => {
          const s = String(c.status || '').trim().toLowerCase();
          const stLabel = s === 'sold' || s === 'ขายแล้ว' ? 'ขายแล้ว' : s === 'reserved' || s === 'จองแล้ว' || s === 'ติดจอง' ? 'ติดจอง' : 'พร้อมขาย';
          const codeKey = c.car_code?.trim().toUpperCase() || '';
          const repair = codeKey ? approvedExpenseByCar[codeKey] || 0 : 0;
          const base = Number(c.cost_price) || 0;
          const soldPrice = Number(c.actual_sold_price) || Number(c.price) || 0;
          const profit = base > 0 ? soldPrice - (base + repair) : 0;

          return (
            <tr key={c.id} className="border-b">
              <td className="p-1.5 border">
                <div className="font-bold">{c.car_code ? `[${c.car_code}] ` : ''}{c.title || `${c.brand} ${c.model}`}</div>
                {c.plate && <div className="text-[10px] text-slate-500">ทะเบียน: {c.plate}</div>}
              </td>
              <td className="p-1.5 border text-center font-bold">{stLabel}</td>
              <td className="p-1.5 border text-right">{formatBaht(c.price)}</td>
              <td className="p-1.5 border text-right font-bold">{formatBaht(soldPrice)}</td>
              {printDoc.is_owner && (
                <>
                  <td className="p-1.5 border text-right">{base > 0 ? formatBaht(base) : '-'}</td>
                  <td className="p-1.5 border text-right">{repair > 0 ? `+${formatBaht(repair)}` : '-'}</td>
                  <td className={`p-1.5 border text-right font-bold ${profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {base > 0 ? `${profit >= 0 ? '+' : ''}${formatBaht(profit)}` : 'รอลงทุน'}
                  </td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
  ) : (printDoc.doc_type as string) === 'deals_report' ? (
  <div className="relative z-10 space-y-4 text-xs text-slate-800">
    <div className="flex justify-between items-center border-b-2 border-purple-900 pb-3">
      <div>
        <h2 className="text-lg font-extrabold text-purple-950">รายงานงานขาย & จัดไฟแนนซ์</h2>
        <p className="text-slate-500">บริษัท พี.เอ็ม.เอส ออโต้ เซ็นเตอร์ จำกัด (มธุรส รถมือสอง)</p>
      </div>
      <div className="text-right text-slate-600">
        <p>วันที่พิมพ์: <strong>{printDoc.doc_date}</strong></p>
        <p>จำนวน: <strong>{printDoc.deals_list?.length || 0} เคส</strong></p>
      </div>
    </div>

    <table className="w-full border-collapse text-[11px]">
      <thead>
        <tr className="bg-purple-950 text-white text-left">
          <th className="p-2 border">รหัส / รุ่นรถยนต์</th>
          <th className="p-2 border">ลูกค้า / เบอร์โทร</th>
          <th className="p-2 border text-right">ราคาขาย / ดาวน์</th>
          <th className="p-2 border text-right">ยอดจัดไฟแนนซ์</th>
          <th className="p-2 border">ไฟแนนซ์ / เซลส์</th>
          <th className="p-2 border text-center">สถานะ</th>
        </tr>
      </thead>
      <tbody>
        {(printDoc.deals_list || []).map((d: any) => {
          const stLabel = (DEAL_STATUS_MAP[d.deal_status as DealStatus] || DEAL_STATUS_MAP.booked).label;
          return (
            <tr key={d.id} className="border-b">
              <td className="p-1.5 border font-bold">
                {d.car_code ? `[${d.car_code}] ` : ''}{d.car_title}
              </td>
              <td className="p-1.5 border">
                <div className="font-bold">{d.customer_name}</div>
                <div className="text-[10px] text-slate-500">{d.customer_phone}</div>
              </td>
              <td className="p-1.5 border text-right">
                <div className="font-bold">{formatBaht(d.selling_price)}</div>
                <div className="text-[10px] text-slate-500">ดาวน์ {formatBaht(d.down_payment)}</div>
              </td>
              <td className="p-1.5 border text-right font-semibold">
                {Number(d.finance_amount) > 0 ? formatBaht(d.finance_amount) : '-'}
              </td>
              <td className="p-1.5 border">
                <div>{d.finance_bank || '-'}</div>
                <div className="text-[10px] text-purple-900 font-bold">เซลส์: {d.sales_person}</div>
              </td>
              <td className="p-1.5 border text-center font-bold">{stLabel}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
  ) : (printDoc.doc_type as string) === 'sales_summary_report' ? (
  <div className="relative z-10 space-y-4 text-xs text-slate-800">
    {/* หัวรายงาน */}
    <div className="flex justify-between items-center border-b-2 border-purple-900 pb-3">
      <div>
        <h2 className="text-lg font-extrabold text-purple-950">
          รายงานสรุปข้อมูลการปล่อยรถ & ผลประกอบการ
        </h2>
        <p className="text-slate-500">
          บริษัท พี.เอ็ม.เอส ออโต้ เซ็นเตอร์ จำกัด (มธุรส รถมือสอง) • ช่วงเวลา: <strong>{printDoc.period_label}</strong>
        </p>
      </div>
      <div className="text-right text-slate-600">
        <p>วันที่พิมพ์: <strong>{printDoc.doc_date}</strong></p>
        <p>รายการลูกค้า: <strong>{printDoc.sales_customers?.length || 0} เคส</strong></p>
      </div>
    </div>

    {/* การ์ดสรุปยอด 4 ช่อง */}
    <div className="grid grid-cols-4 gap-3">
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
        <p className="text-[11px] font-bold text-emerald-800">ปล่อยรถสำเร็จ</p>
        <p className="text-lg font-black text-emerald-950">{printDoc.summary_stats?.totalCount || 0} คัน</p>
      </div>
      <div className="rounded-xl bg-purple-50 border border-purple-200 p-2.5">
        <p className="text-[11px] font-bold text-purple-800">ยอดขายปล่อยรถรวม</p>
        <p className="text-base font-black text-purple-950">{formatBaht(printDoc.summary_stats?.totalSales || 0)} บ.</p>
      </div>
      <div className="rounded-xl bg-sky-50 border border-sky-200 p-2.5">
        <p className="text-[11px] font-bold text-sky-800">เงินเข้าบัญชีสุทธิ</p>
        <p className="text-base font-black text-sky-950">{formatBaht(printDoc.summary_stats?.netCashIn || 0)} บ.</p>
      </div>
      {printDoc.is_owner && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5">
          <p className="text-[11px] font-bold text-amber-800">กำไรสุทธิบริษัทคงเหลือ</p>
          <p className="text-base font-black text-emerald-700">
            {formatBaht(printDoc.summary_stats?.companyNetProfit || 0)} บ.
          </p>
        </div>
      )}
    </div>

    {/* ตารางรายการปล่อยรถ */}
    <table className="w-full border-collapse text-[11px]">
      <thead>
        <tr className="bg-purple-950 text-white text-left">
          <th className="p-2 border">วันที่</th>
          <th className="p-2 border">ลูกค้า / เบอร์โทร</th>
          <th className="p-2 border">รหัส / รุ่นรถยนต์</th>
          <th className="p-2 border text-right">ราคาขาย</th>
          <th className="p-2 border text-right">เงินเข้าบัญชี</th>
          <th className="p-2 border">ไฟแนนซ์ / เซลส์</th>
          <th className="p-2 border text-center">สถานะ</th>
        </tr>
      </thead>
      <tbody>
        {(printDoc.sales_customers || []).map((d: any) => {
          const stLabel = (DEAL_STATUS_MAP[d.deal_status as DealStatus] || DEAL_STATUS_MAP.booked).label;
          const dateLabel = d.delivery_date || (d.created_at ? String(d.created_at).slice(0, 10) : '-');
          const netCash =
            (Number(d.down_payment) || 0) +
            (Number(d.finance_amount) || 0) +
            (Number(d.finance_com) || 0) -
            (Number(d.sub_down) || 0);

          return (
            <tr key={d.id} className="border-b">
              <td className="p-1.5 border">{dateLabel}</td>
              <td className="p-1.5 border">
                <div className="font-bold">{d.customer_name}</div>
                <div className="text-[10px] text-slate-500">{d.customer_phone || '-'}</div>
              </td>
              <td className="p-1.5 border font-semibold">
                {d.car_code ? `[${d.car_code}] ` : ''}{d.car_title}
              </td>
              <td className="p-1.5 border text-right font-bold">{formatBaht(d.selling_price)}</td>
              <td className="p-1.5 border text-right text-sky-800 font-semibold">
                {formatBaht(netCash > 0 ? netCash : d.selling_price)}
              </td>
              <td className="p-1.5 border">
                <div>{d.finance_bank || '-'}</div>
                <div className="text-[10px] text-purple-900 font-bold">เซลส์: {d.sales_person || '-'}</div>
              </td>
              <td className="p-1.5 border text-center font-bold">{stLabel}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
) : (





            <div className="relative z-10 space-y-4 text-xs text-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-6 items-start">
                <div className="sm:col-span-7 print:col-span-7 space-y-4">
                  <div className="space-y-1.5">
                                       <img
                      src="/logo-maturod.png"
                      alt="โลโก้ มธุรส รถมือสอง"
                      className="h-16 w-auto object-contain"
                    />

                                      <p className="font-extrabold text-sm text-slate-950 pt-1">
                      บริษัท พี.เอ็ม.เอส ออโต้ เซ็นเตอร์ จำกัด (สำนักงานใหญ่)
                    </p>
                    <p className="text-slate-600 leading-snug">
                      ที่อยู่ : 136/294 ถนนบางขุนเทียน-ชายทะเล ซอยเทียนทะเล 20 แขวงแสมดำ เขตบางขุนเทียน กรุงเทพฯ 10150
                    </p>
                    <p className="text-slate-600">
                      เลขประจำตัวผู้เสียภาษี : 0105559022780 
                    </p>
                    <p className="text-slate-600">เบอร์มือถือ 094-226-4455</p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 space-y-1">
                    <p className="font-bold text-purple-900 text-[11px]">ลูกค้า</p>
                    {printDoc.customer_name ? (
                      <>
                        <p className="font-extrabold text-sm text-slate-950">{printDoc.customer_name}</p>
                        {printDoc.customer_address && (
                          <p className="text-slate-600">{printDoc.customer_address}</p>
                        )}
                        {printDoc.customer_tax_id && (
                          <p className="text-slate-600">เลขประจำตัวผู้เสียภาษี {printDoc.customer_tax_id}</p>
                        )}
                        {printDoc.customer_phone && (
                          <p className="text-slate-600">เบอร์โทรศัพท์ {printDoc.customer_phone}</p>
                        )}
                      </>
                    ) : (
                      <div className="space-y-1.5 pt-1 text-slate-400">
                        <p>ชื่อลูกค้า / บริษัท : ........................................................................</p>
                        <p>ที่อยู่ : ..........................................................................................</p>
                        <p>เลขผู้เสียภาษี : .................................... เบอร์โทร : ............................</p>
                      </div>
                    )}
                  </div>

                </div>

                <div className="sm:col-span-5 print:col-span-5 space-y-3 pt-2">
                  <h2 className="text-2xl font-extrabold text-purple-900 tracking-tight">
                    {printDoc.doc_type === 'vat' ? 'ใบกำกับภาษี / ใบเสร็จ' : 'ใบเสนอราคา'}
                  </h2>

                  <div className="border-t border-b border-slate-200 py-2.5 space-y-1.5 text-xs">
                    <div className="grid grid-cols-3">
                      <span className="font-bold text-purple-900">เลขที่</span>
                      <span className="col-span-2 font-semibold text-slate-900">{printDoc.doc_number}</span>
                    </div>
                    <div className="grid grid-cols-3">
                      <span className="font-bold text-purple-900">วันที่</span>
                      <span className="col-span-2 text-slate-800">{printDoc.doc_date}</span>
                    </div>
                    {printDoc.doc_type === 'quotation' && (
                      <div className="grid grid-cols-3">
                        <span className="font-bold text-purple-900">เครดิต</span>
                        <span className="col-span-2 text-slate-800">7 วัน</span>
                      </div>
                    )}
                                        <div className="grid grid-cols-12 items-baseline">
                      <span className="col-span-3 font-bold text-purple-900">ผู้ขาย</span>
                      <span className="col-span-9 font-semibold text-slate-800 text-[11px] whitespace-nowrap">
                        บริษัท พี.เอ็ม.เอส ออโต้ เซ็นเตอร์ จำกัด
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-baseline text-xs pt-0.5">
                    <span className="col-span-3 font-bold text-purple-900">ชื่องาน</span>
                    <span className="col-span-9 text-slate-800 font-medium text-[11px]">
                      {printDoc.doc_type === 'quotation' ? 'เสนอราคาจำหน่ายรถยนต์มือสอง' : 'จำหน่ายรถยนต์มือสอง'}
                    </span>
                  </div>

                </div>
              </div>
              <div className="pt-2">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-t-2 border-b-2 border-purple-900 text-purple-950 font-extrabold bg-purple-50/50">
                      <th className="py-2.5 px-2 text-center w-10">#</th>
                      <th className="py-2.5 px-2 text-left">รายละเอียด</th>
                      <th className="py-2.5 px-2 text-center w-16">จำนวน</th>
                      <th className="py-2.5 px-2 text-right w-28">ราคาต่อหน่วย</th>
                      <th className="py-2.5 px-2 text-right w-20">ส่วนลด</th>
                      <th className="py-2.5 px-2 text-right w-28">มูลค่า</th>
                    </tr>
                  </thead>
                                    <tbody className="divide-y divide-slate-200 border-b border-slate-300">
                    <tr>
                      <td className="py-3 px-2 text-center align-top font-semibold">1</td>
                      <td className="py-3 px-2 align-top space-y-1">
                        <p className="font-bold text-slate-950">
                          {printDoc.car_code ? `[รหัส ${printDoc.car_code}] ` : ''}
                          {printDoc.car_title}
                        </p>
                                               {printDoc.doc_type === 'quotation' && (
                          <div className="text-[11px] text-slate-600 space-y-0.5">
                            <p>• ประเภทการซื้อ: <strong>{printDoc.finance_bank || '-'}</strong></p>
                            {printDoc.installment_months > 0 && (
                              <p>
                                • ยอดจัดไฟแนนซ์: <strong>{formatBaht(printDoc.subtotal_amount)} บาท</strong> | ผ่อน{' '}
                                <strong>{printDoc.installment_months} งวด</strong> งวดละประมาณ{' '}
                                <strong className="text-purple-950">
                                  {formatBaht(printDoc.monthly_installment)} บาท/เดือน
                                </strong>
                              </p>
                            )}
                          </div>
                        )}

                      </td>
                      <td className="py-3 px-2 text-center align-top">1 คัน</td>
                      <td className="py-3 px-2 text-right align-top">
                        {formatBaht(printDoc.vat_amount > 0 ? printDoc.subtotal_amount : printDoc.grand_total)}
                      </td>
                      <td className="py-3 px-2 text-right align-top">0.00</td>
                      <td className="py-3 px-2 text-right align-top font-bold">
                        {formatBaht(printDoc.vat_amount > 0 ? printDoc.subtotal_amount : printDoc.grand_total)}
                      </td>
                                        </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-4 items-end pt-1">
                <div className="sm:col-span-7 print:col-span-7">
                  <p className="text-xs font-bold text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 inline-block">
                    ({bahtText(printDoc.grand_total)})
                  </p>
                </div>
                <div className="sm:col-span-5 print:col-span-5 space-y-1.5 text-xs">
                  <div className="flex justify-between px-2">
                    <span className="font-bold text-purple-900">รวมเป็นเงิน</span>
                    <span className="font-semibold">
                    {formatBaht(printDoc.vat_amount > 0 ? printDoc.subtotal_amount : printDoc.grand_total)} บาท
                    </span>
                  </div>
                  {printDoc.vat_amount > 0 && (

                    <div className="flex justify-between px-2">
                      <span className="font-bold text-purple-900">ภาษีมูลค่าเพิ่ม 7%</span>
                      <span className="font-semibold">{formatBaht(printDoc.vat_amount)} บาท</span>
                    </div>
                  )}
                  <div className="flex justify-between px-2 py-1.5 bg-amber-50 rounded-lg border border-amber-200 font-extrabold text-purple-950">
                    <span>จำนวนเงินรวมทั้งสิ้น</span>
                    <span>{formatBaht(printDoc.grand_total)} บาท</span>
                  </div>
                </div>
              </div>

              {printDoc.note && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="font-extrabold text-purple-900">หมายเหตุเพิ่มเติม</p>
                  <p className="text-slate-700 mt-0.5">• {printDoc.note}</p>
                </div>
              )}
              {printDoc.doc_type === 'quotation' && (
                <div className="space-y-2.5 text-[11px] leading-relaxed text-slate-800">
                  <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-3 space-y-1">
                    <p className="font-extrabold text-purple-950 text-xs">
                      เงื่อนไขการรับประกันสินค้า (Warranty)
                    </p>
                    <p>
                      <strong>การรับประกัน :</strong> รับประกันโครงสร้างไม่มีชนหนัก พลิกคว่ำ จมน้ำ ไฟไหม้ ตัดต่อ ยินดีรับซื้อคืน
                      รับประกันเครื่องยนต์และระบบเกียร์ เป็นระยะเวลา 1 ปี หรือ 10,000 กิโลเมตร (แล้วแต่ระยะใดถึงก่อน)
                      รับประกันเลขไมล์แท้ 
                    </p>
                    <p>
                      <strong>เงื่อนไขเพิ่มเติม :</strong> ไม่คุ้มครองความเสียหายที่เกิดจากการชนหนัก พลิกคว่ำ จมน้ำ หรือการดัดแปลงสภาพเครื่องยนต์หลังจากส่งมอบรถ
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                      <p className="font-extrabold text-slate-900 text-xs">หมายเหตุสำคัญ (Disclaimer)</p>
                      <ol className="list-decimal list-inside space-y-0.5 text-slate-700">
                        <li>รายการคำนวณเงินดาวน์ ดอกเบี้ย และค่างวดข้างต้นเป็นการคำนวณเบื้องต้นเพื่อประกอบการตัดสินใจเท่านั้น</li>
                        <li>ยอดจัดไฟแนนซ์ อัตราดอกเบี้ย ค่างวด และผลการอนุมัติเงื่อนไขเป็นไปตามที่สถาบันการเงินหรือบริษัทไฟแนนซ์กำหนด ขึ้นอยู่กับเครดิตและเอกสารของผู้เช่าซื้อ</li>
                        <li>ราคาและเงื่อนไขในใบเสนอราคานี้มีผลบังคับใช้ 7 วันเท่านั้น</li>
                      </ol>
                    </div>

                    <div className="rounded-xl border border-amber-300 bg-amber-50/60 p-3 space-y-1">
                      <p className="font-extrabold text-purple-950 text-xs">ขั้นตอนการจองรถยนต์ (Booking Process)</p>
                      <p className="font-bold text-slate-900">
  เงินมัดจำการจอง {formatBaht(printDoc.down_payment)} บาท ({bahtText(printDoc.down_payment)}) ต่อคัน
</p>

                      <div className="pt-1 border-t border-amber-200/80 space-y-0.5">
                        <p className="font-bold text-purple-900">ช่องทางการโอนเงินจอง</p>
                        <p><strong>ธนาคาร:</strong> ทหารไทยธนชาต (TTB)</p>
                        <p><strong>ชื่อบัญชี:</strong> นายพิเชฐ อัศวสุวรรณ์</p>
                        <p><strong>เลขที่บัญชี:</strong> <span className="font-extrabold text-purple-950">285-202-4849</span></p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

                             <div className="flex justify-end pt-6 text-center text-xs">
                <div className="w-full max-w-xs space-y-2">
                  <p className="font-bold text-slate-800">
                    ในนาม บริษัท พี.เอ็ม.เอส ออโต้ เซ็นเตอร์ จำกัด
                  </p>
                  <div className="grid grid-cols-2 gap-4 pt-8">
                    <div>
                      <p className="border-b border-slate-400 h-5"></p>
                      <p className="mt-1 text-[11px] text-slate-600">ผู้เสนอราคา</p>
                    </div>
                    <div>
                      <p className="border-b border-slate-400 h-5"></p>
                      <p className="mt-1 text-[11px] text-slate-600">วันที่</p>
                    </div>
                  </div>
                </div>
              </div>

                  </div>
    )}
  </div>
</div>

      
              </>
      )}


      <aside className="w-full lg:w-64 bg-purple-950 text-white flex flex-col justify-between shrink-0 print:hidden">
        <div className="p-4 space-y-5">
          <div className="border-b border-purple-800 pb-4">
            <span className="inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-300 text-purple-950">
              OFFICE SYSTEM
            </span>
            <h1 className="text-base font-extrabold mt-1">มธุรส รถมือสอง</h1>
            <p className="text-[11px] text-purple-200 mt-0.5">
              ผู้ใช้งาน: <strong className="text-amber-300">{currentUser.name}</strong>
            </p>
          </div>

          <nav className="flex flex-col gap-1.5 text-xs font-extrabold">
                        <button
              type="button"
              onClick={() => setActiveTab('profit')}
              className={`w-full text-left px-3.5 py-3 rounded-xl transition cursor-pointer ${
                activeTab === 'profit' ? 'bg-amber-300 text-purple-950' : 'text-purple-100 hover:bg-purple-900'
              }`}
            >
              {currentUser.role === 'owner' ? '1. สต๊อกรถ & ต้นทุน-กำไร' : '1. สต๊อกรถ & เอกสาร'}
            </button>


            <button
              type="button"
              onClick={() => setActiveTab('crm')}
              className={`w-full text-left px-3.5 py-3 rounded-xl transition cursor-pointer ${
                activeTab === 'crm' ? 'bg-amber-300 text-purple-950' : 'text-purple-100 hover:bg-purple-900'
              }`}
            >

              2. งานขาย & จัดไฟแนนซ์ ({deals.length})

            </button>
            <button
  type="button"
  onClick={() => setActiveTab('sales_summary')}
  className={`w-[calc(100%-1rem)] ml-4 text-left px-3.5 py-2.5 rounded-xl text-xs transition cursor-pointer ${
    activeTab === 'sales_summary'
      ? 'bg-amber-300 text-purple-950 font-extrabold'
      : 'text-purple-200 hover:bg-purple-900'
  }`}
>
  ↳ 2.1 สรุปข้อมูลการปล่อยรถ
</button>
<button
  type="button"
  onClick={() => setActiveTab('crm_leads')}
  className={`w-[calc(100%-1rem)] ml-4 text-left px-3.5 py-2.5 rounded-xl text-xs transition cursor-pointer ${
    activeTab === 'crm_leads'
      ? 'bg-amber-300 text-purple-950 font-extrabold'
      : 'text-purple-200 hover:bg-purple-900'
  }`}
>
  ↳ 2.2 ลูกค้า &amp; การติดตาม (CRM) ({crmLeads.length})
</button>

            <button
              type="button"
              onClick={() => setActiveTab('expenses')}
              className={`w-full text-left px-3.5 py-3 rounded-xl transition cursor-pointer ${
                activeTab === 'expenses' ? 'bg-amber-300 text-purple-950' : 'text-purple-100 hover:bg-purple-900'
              }`}
            >
              3. เบิกเงินสดย่อย & เก็บงาน ({expenses.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('vat')}
              className={`w-full text-left px-3.5 py-3 rounded-xl transition cursor-pointer ${
                activeTab === 'vat' ? 'bg-amber-300 text-purple-950' : 'text-purple-100 hover:bg-purple-900'
              }`}
            >
              4. ออกใบกำกับภาษี (VAT 7%)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quotation')}
              className={`w-full text-left px-3.5 py-3 rounded-xl transition cursor-pointer ${
                activeTab === 'quotation' ? 'bg-amber-300 text-purple-950' : 'text-purple-100 hover:bg-purple-900'
              }`}
            >
              5. ทำใบเสนอราคา (Quotation)
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-purple-800 space-y-2 text-xs font-bold">
                    {currentUser.role === 'owner' && (
            <button
              type="button"
              onClick={() => {
                fetchOfficeUsers();
                setShowUserModal(true);
              }}
              className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-purple-950 font-extrabold cursor-pointer shadow-sm"
            >
              ตั้งค่ารหัส / พนักงาน
            </button>
          )}

          <button
            type="button"
            onClick={loadOfficeData}
            className="w-full py-2 rounded-xl bg-purple-800 hover:bg-purple-700 cursor-pointer"
          >
            
            {isLoading ? 'กำลังโหลด...' : 'รีเฟรชข้อมูลล่าสุด'}
          </button>
          <Link href="/" className="block text-center py-2 rounded-xl bg-white/10 hover:bg-white/20">
            กลับหน้าเว็บลูกค้า
          </Link>
            <Link
              href="/admin"
              className="block w-full text-center py-2 rounded-xl bg-amber-400 text-purple-950 font-bold hover:bg-amber-300"
            >
              ไปหน้าจัดการสต็อก (Admin)
            </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 cursor-pointer"
          >
            ออกจากระบบ
          </button>
        </div>
      </aside>

            <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6 print:hidden">


               {activeTab === 'profit' && (

          <section className="space-y-5">
                        {currentUser.role === 'owner' && (

            <form
              onSubmit={handleSaveProfitCar}
              className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-950">
                    บันทึกต้นทุนรับเข้า & ราคาขายจริงรายคัน
                  </h2>
                  <p className="text-xs text-slate-500">
                    พิมพ์รหัสรถ (เช่น MT-005) หรือคลิกเลือกรถในตารางด้านล่างเพื่อแก้ไขตัวเลข
                  </p>
                </div>
               <button
  type="button"
  onClick={() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const listToPrint = cars.filter((c) => {
      const s = String(c.status || '').trim().toLowerCase();
      const st = s === 'sold' || s === 'ขายแล้ว' ? 'sold' : s === 'reserved' || s === 'จองแล้ว' || s === 'ติดจอง' ? 'reserved' : 'available';
      if (stockStatusFilter !== 'all' && st !== stockStatusFilter) return false;
      const q = stockSearch.trim().toLowerCase();
      if (!q) return true;
      return [c.car_code, c.title, c.brand, c.model, c.plate, String(c.year || '')].filter(Boolean).join(' ').toLowerCase().includes(q);
    });

    setPrintDoc({
      doc_type: 'stock_report',
      doc_number: `STOCK-${todayStr}`,
      doc_date: new Date().toLocaleDateString('th-TH'),
      stock_cars: listToPrint,
      is_owner: currentUser.role === 'owner',
    } as any);
  }}
  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-extrabold cursor-pointer print:hidden"
>
  พิมพ์ / บันทึกตารางเป็น PDF
</button>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">รหัสรถ (พิมพ์เพื่อดึงข้อมูล) *</label>
                  <input
                    type="text"
                    value={profitCarCodeInput}
                    onChange={(e) => handleSelectProfitCarByCode(e.target.value)}
                    placeholder="เช่น MT-005"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">รุ่นรถที่เลือก</label>
                  <input
                    type="text"
                    readOnly
                    value={
                      selectedProfitCar
                        ? `${selectedProfitCar.brand} ${selectedProfitCar.model} ปี ${selectedProfitCar.year}`
                        : 'ไม่พบรหัสรถนี้ในสต๊อก'
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ราคาทุนรับเข้า (บาท) *</label>
                  <input
                    type="number"
                    required
                    disabled={!selectedProfitCarId}
                    value={costInput}
                    onChange={(e) => setCostInput(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ราคาขายจริง (บาท) *</label>
                  <input
                    type="number"
                    required
                    disabled={!selectedProfitCarId}
                    value={actualSoldInput}
                    onChange={(e) => setActualSoldInput(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-emerald-800"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-emerald-700">{profitSaveNotice}</span>
                <button
                  type="submit"
                  disabled={!selectedProfitCarId}
                  className="px-6 py-2.5 rounded-xl bg-purple-900 hover:bg-purple-800 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
                >
                  บันทึกต้นทุน & ราคาขายจริง
                </button>
              </div>
            </form>
            )}

            {(() => {

              const isOwner = currentUser.role === 'owner';
              const normalizeStatus = (st?: string | null): 'available' | 'reserved' | 'sold' => {
                const s = String(st || '').trim().toLowerCase();
                if (s === 'sold' || s === 'ขายแล้ว') return 'sold';
                if (s === 'reserved' || s === 'จองแล้ว' || s === 'ติดจอง') return 'reserved';
                return 'available';
              };

              const getDaysInStock = (intakeDate?: string | null) => {
                if (!intakeDate) return 0;
                const start = new Date(intakeDate);
                if (Number.isNaN(start.getTime())) return 0;
                const diff = Date.now() - start.getTime();
                return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));

              };

              const activeCars = cars.filter((c) => normalizeStatus(c.status) !== 'sold');
              const soldCars = cars.filter((c) => normalizeStatus(c.status) === 'sold');

              const totalSunkCapital = activeCars.reduce((sum, c) => {
                const codeKey = c.car_code?.trim().toUpperCase() || '';
                const repair = codeKey ? approvedExpenseByCar[codeKey] || 0 : 0;
                return sum + (Number(c.cost_price) || 0) + repair;
              }, 0);

              const totalRealizedProfit = soldCars.reduce((sum, c) => {
                const base = Number(c.cost_price) || 0;
                if (base <= 0) return sum;
                const codeKey = c.car_code?.trim().toUpperCase() || '';
                const repair = codeKey ? approvedExpenseByCar[codeKey] || 0 : 0;
                const soldPrice = Number(c.actual_sold_price) || Number(c.price) || 0;
                return sum + (soldPrice - (base + repair));
              }, 0);

              const filteredStock = cars.filter((c) => {
                const st = normalizeStatus(c.status);
                if (stockStatusFilter !== 'all' && st !== stockStatusFilter) return false;
                const q = stockSearch.trim().toLowerCase();
                if (!q) return true;
                const hay = [c.car_code, c.title, c.brand, c.model, c.plate, String(c.year || '')]
                  .filter(Boolean)
                  .join(' ')
                  .toLowerCase();
                return hay.includes(q);
              });

              const handleExportStockCSV = () => {
                const headers = isOwner
                  ? ['รหัสรถ', 'รุ่นรถ', 'ทะเบียน', 'สถานะ', 'ค้างสต๊อก(วัน)', 'ราคาตั้งขาย', 'ราคาขายจริง', 'ทุนรับเข้า', 'ค่าเก็บงาน', 'กำไรสุทธิ']
                  : ['รหัสรถ', 'รุ่นรถ', 'ทะเบียน', 'สถานะ', 'ค้างสต๊อก(วัน)', 'ราคาตั้งขาย'];
                const rows = filteredStock.map((c) => {
                  const st = normalizeStatus(c.status);
                  const stLabel = st === 'sold' ? 'ขายแล้ว' : st === 'reserved' ? 'ติดจอง' : 'พร้อมขาย';
                  const days = getDaysInStock(c.intake_date);
                  const codeKey = c.car_code?.trim().toUpperCase() || '';
                  const repair = codeKey ? approvedExpenseByCar[codeKey] || 0 : 0;
                  const base = Number(c.cost_price) || 0;
                  const soldPrice = Number(c.actual_sold_price) || Number(c.price) || 0;
                  const profit = base > 0 ? soldPrice - (base + repair) : 0;
                  const carName = c.title || `${c.brand} ${c.model} ปี ${c.year}`;
                  return isOwner
                    ? [c.car_code || '', carName, c.plate || '', stLabel, days, Number(c.price) || 0, soldPrice, base, repair, profit]
                    : [c.car_code || '', carName, c.plate || '', stLabel, days, Number(c.price) || 0];
                });
                const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
                const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.setAttribute('download', `สต๊อกรถ_มธุรส_${new Date().toISOString().slice(0, 10)}.csv`);
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                              };

                              return (
                <div className="space-y-4">
                  {/* แถบสรุปยอด 2 กลุ่มด้านบน */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-extrabold text-purple-900">
                          กลุ่มรถพร้อมขาย / ติดจองในสต๊อก
                        </p>
                        <p className="text-2xl font-black text-purple-950 mt-1">
                          {activeCars.length} <span className="text-sm font-bold">คัน</span>
                        </p>
                      </div>
                      {isOwner && (
                        <div className="text-right">
                          <p className="text-[11px] font-bold text-slate-500">เงินทุนจมในสต๊อกรวม</p>
                          <p className="text-lg font-black text-amber-700">
                            {formatBaht(totalSunkCapital)} บ.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-extrabold text-emerald-900">
                          กลุ่มรถที่ขายแล้ว (ปล่อยรถสำเร็จ)
                        </p>
                        <p className="text-2xl font-black text-emerald-950 mt-1">
                          {soldCars.length} <span className="text-sm font-bold">คัน</span>
                        </p>
                      </div>
                      {isOwner && (
                        <div className="text-right">
                          <p className="text-[11px] font-bold text-slate-500">กำไรสุทธิที่รับรู้จริงรวม</p>
                          <p className={`text-lg font-black ${totalRealizedProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                            {totalRealizedProfit >= 0 ? '+' : ''}{formatBaht(totalRealizedProfit)} บ.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* แถบค้นหา + ตัวกรองสถานะ + Export CSV */}
                  <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'all', label: `ทั้งหมด (${cars.length})` },
                            { id: 'available', label: 'พร้อมขาย' },
                            { id: 'reserved', label: 'ติดจอง' },
                            { id: 'sold', label: 'ขายแล้ว' },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStockStatusFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                              stockStatusFilter === tab.id
                                ? 'bg-purple-900 text-white border-purple-900'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={stockSearch}
                          onChange={(e) => setStockSearch(e.target.value)}
                          placeholder="ค้นหารหัสรถ, รุ่น, ทะเบียน..."
                          className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs w-full sm:w-60"
                        />
                        <button
                          type="button"
                          onClick={handleExportStockCSV}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0"
                        >
                          Export Excel (.csv)
                        </button>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-purple-950 text-white">
                            <th className="p-3 rounded-tl-xl">รหัส / รถยนต์</th>
                            <th className="p-3 text-center">สถานะ</th>
                            <th className="p-3 text-center">ค้างสต๊อก</th>
                            <th className="p-3 text-right">ราคาตั้งขาย</th>
                            {isOwner && (
                              <>
                                <th className="p-3 text-right">ราคาขายจริง</th>
                                <th className="p-3 text-right">ทุนรับเข้า</th>
                                <th className="p-3 text-right">ค่าเก็บงาน</th>
                                <th className="p-3 text-right">กำไรสุทธิ</th>
                              </>
                            )}
                            <th className="p-3 rounded-tr-xl text-center">เอกสารรถ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredStock.map((car) => {
                            const st = normalizeStatus(car.status);
                            const days = getDaysInStock(car.intake_date);
                            const codeKey = car.car_code?.trim().toUpperCase() || '';
                            const repairCost = codeKey ? approvedExpenseByCar[codeKey] || 0 : 0;
                            const baseCost = Number(car.cost_price) || 0;
                                                        const budgetLimit = Number(car.repair_budget) || 0;
                            const isOverBudget = budgetLimit > 0 && repairCost > budgetLimit;

                            const totalCost = baseCost + repairCost;
                            const listPrice = Number(car.price) || 0;
                            const realSold = Number(car.actual_sold_price) || listPrice;
                            const profit = realSold - totalCost;
                            const docCount = Array.isArray(car.internal_docs) ? car.internal_docs.length : 0;
                            return (
                              <tr
                                key={car.id}
                                onClick={() => {
                                  if (isOwner && car.car_code) {
                                    handleSelectProfitCarByCode(car.car_code);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }
                                }}
                                className={`hover:bg-purple-50/70 ${isOwner ? 'cursor-pointer' : ''}`}
                              >
                                <td className="p-3">
                                  <p className="font-extrabold text-purple-950">
                                    {car.car_code ? `[${car.car_code}] ` : ''}
                                    {car.title || `${car.brand} ${car.model} ปี ${car.year}`}
                                  </p>
                                  <p className="text-[11px] text-slate-500">ทะเบียน: {car.plate || '-'}</p>
                                </td>
                                <td className="p-3 text-center">
                                  <span
                                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                                      st === 'sold'
                                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                        : st === 'reserved'
                                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                                        : 'bg-sky-100 text-sky-800 border-sky-300'
                                    }`}
                                  >
                                    {st === 'sold' ? 'ขายแล้ว' : st === 'reserved' ? 'ติดจอง' : 'พร้อมขาย'}
                                  </span>
                                </td>
                                <td className="p-3 text-center font-bold">
                                  <span className={days >= 60 ? 'text-rose-600' : 'text-slate-700'}>
                                    {days} วัน
                                  </span>
                                </td>
                                <td className="p-3 text-right text-slate-700 font-semibold">
                                  {formatBaht(listPrice)} บ.
                                </td>
                                {isOwner && (
                                  <>
                                    <td className="p-3 text-right font-extrabold text-blue-900">
                                      {formatBaht(realSold)} บ.
                                    </td>
                                    <td className="p-3 text-right">
                                      {baseCost > 0 ? `${formatBaht(baseCost)} บ.` : <span className="text-slate-400">-</span>}
                                    </td>
                                                                        <td className={`p-3 text-right font-semibold ${isOverBudget ? 'bg-rose-50 text-rose-700' : 'text-amber-700'}`}>
                                      <div>+{formatBaht(repairCost)} บ.</div>
                                      {budgetLimit > 0 && (
                                        <div className="text-[10px] text-slate-500">งบ: {formatBaht(budgetLimit)} บ.</div>
                                      )}
                                      {isOverBudget && (
                                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold">
                                          ⚠️ เกินงบ +{formatBaht(repairCost - budgetLimit)}
                                        </span>
                                      )}
                                    </td>

                                    <td className="p-3 text-right">
                                      {baseCost <= 0 ? (
                                        <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                                          รอลงทุน
                                        </span>
                                      ) : (
                                        <span className={`font-extrabold ${profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                          {profit >= 0 ? '+' : ''}
                                          {formatBaht(profit)} บ.
                                        </span>
                                      )}
                                    </td>
                                  </>
                                )}
                                <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => setViewingDocsCar(car)}
                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${
                                      docCount > 0
                                        ? 'bg-indigo-100 hover:bg-indigo-200 text-indigo-900'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                    }`}
                                  >
                                    📁 {docCount > 0 ? `ดูเอกสาร (${docCount})` : 'ไม่มีเอกสาร'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
})()}


          </section>
        )}


        {activeTab === 'crm' && (
          <section className="space-y-5">
            <form
              onSubmit={handleAddDeal}
              className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-950">
                  บันทึกเคสลูกค้าจองรถ & ยื่นจัดไฟแนนซ์ใหม่
                </h2>
                <button
  type="button"
  onClick={() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const listToPrint = deals.filter((d) => {
      const matchStatus = dealFilter === 'all' ? true : d.deal_status === dealFilter;
      const q = dealSearch.trim().toLowerCase();
      if (!q) return matchStatus;
      return [d.customer_name, d.customer_phone, d.car_code, d.car_title, d.sales_person]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    setPrintDoc({
      doc_type: 'deals_report',
      doc_number: `DEALS-${todayStr}`,
      doc_date: new Date().toLocaleDateString('th-TH'),
      deals_list: listToPrint,
    } as any);
  }}
  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-extrabold cursor-pointer print:hidden"
>
  พิมพ์ / บันทึกเป็น PDF
</button>

              </div>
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
  <label className="font-bold text-slate-700">ช่องทางการติดต่อ</label>
  <select
    value={dealChannel}
    onChange={(e) => setDealChannel(e.target.value)}
    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
  >
    <option value="Facebook">Facebook (เพจ)</option>
    <option value="LINE">LINE</option>
    <option value="TikTok">TikTok</option>
    <option value="โทรศัพท์">โทรศัพท์</option>
    <option value="Walk-in หน้าร้าน">Walk-in หน้าร้าน</option>
        <option value="One2Car (วันทูคาร์)">One2Car (วันทูคาร์)</option>
    <option value="TaladROD (ตลาดรถ)">TaladROD (ตลาดรถ)</option>

    <option value="อื่นๆ">อื่นๆ</option>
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
                  <select
                    value={dealBank}
                    onChange={(e) => setDealBank(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    {FINANCE_BANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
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
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เงินจอง / สถานะเงินจอง</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={dealBookingFee}
                      onChange={(e) => setDealBookingFee(e.target.value)}
                      placeholder="เงินจอง (บาท)"
                      className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                    <select
                      value={dealBookingStatus}
                      onChange={(e) => setDealBookingStatus(e.target.value)}
                      className="w-1/2 px-2 py-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                    >
                      <option value="รับจองแล้ว">รับจองแล้ว</option>
                      <option value="คืนจอง">คืนจอง</option>
                      <option value="ยึดจอง">ยึดจอง</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ยอดจัดไฟแนนซ์ (บาท)</label>
                  <input
                    type="number"
                    value={dealFinanceAmount}
                    onChange={(e) => setDealFinanceAmount(e.target.value)}
                    placeholder="ยอดจัดไฟแนนซ์"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="font-bold text-slate-700">ซับดาวน์ (หัก) / ค่าคอมฯ ไฟแนนซ์รับ (บาท)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={dealSubDown}
                      onChange={(e) => setDealSubDown(e.target.value)}
                      placeholder="ซับดาวน์ / ค่าใช้จ่ายหัก"
                      className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                    <input
                      type="number"
                      value={dealFinanceCom}
                      onChange={(e) => setDealFinanceCom(e.target.value)}
                      placeholder="ค่าคอมฯ ไฟแนนซ์รับ"
                      className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                </div>
                                <div className="space-y-1">
                  <label className="font-bold text-slate-700">วันที่รับจอง / วันที่ทำรายการ</label>
                  <input
                    type="date"
                    value={dealBookingDate}
                    onChange={(e) => setDealBookingDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                  />
                </div>
<div className="space-y-1">
  <label className="font-bold text-slate-700">ค่าโอน (บาท)</label>
  <input
    type="number"
    value={dealTransferFee}
    onChange={(e) => setDealTransferFee(e.target.value)}
    placeholder="ค่าโอน (บาท)"
    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
  />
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

                <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-950">
                  ติดตามสถานะเคสลูกค้า ({deals.length} เคส)
                </h3>
                <div className="flex flex-wrap gap-1.5 print:hidden">
                  {(['all', 'booked', 'submitted_finance', 'approved', 'delivered', 'cancelled'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDealFilter(st)}
                        className={`px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer ${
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

              <div className="print:hidden">
                <input
                  type="text"
                  value={dealSearch}
                  onChange={(e) => setDealSearch(e.target.value)}
                  placeholder="🔍 ค้นหาชื่อลูกค้า, เบอร์โทร, รหัสรถ หรือรุ่นรถยนต์..."
                  className="w-full px-4 py-2.5 rounded-xl border border-purple-200 bg-purple-50/40 text-xs sm:text-sm focus:outline-none focus:border-purple-600"
                />
              </div>

              {/* วางโค้ดส่วนที่ 2 ตรงบรรทัดนี้ */}

            </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {deals
                  .filter((d) => {
                    const matchStatus = dealFilter === 'all' ? true : d.deal_status === dealFilter;
                    const q = dealSearch.trim().toLowerCase();
                    if (!q) return matchStatus;
                    const hay = [d.customer_name, d.customer_phone, d.car_code, d.car_title, d.sales_person]
                      .filter(Boolean)
                      .join(' ')
                      .toLowerCase();
                    return matchStatus && hay.includes(q);
                  })
                  .map((deal) => {
                    const st = DEAL_STATUS_MAP[deal.deal_status] || DEAL_STATUS_MAP.booked;
                    const isExpanded = Boolean(expandedDealIds[deal.id]);
                    const matchedCar = deal.car_code
                      ? cars.find((c) => c.car_code?.trim().toUpperCase() === deal.car_code?.trim().toUpperCase())
                      : null;
                    const docCount = Array.isArray(matchedCar?.internal_docs) ? matchedCar.internal_docs.length : 0;

                    return (
                      <div key={deal.id} className="rounded-2xl border border-purple-200 bg-purple-50/30 overflow-hidden transition">
                        <div
                          onClick={() => setExpandedDealIds((prev) => ({ ...prev, [deal.id]: !prev[deal.id] }))}
                          className="p-3.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-purple-100/60 transition"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs sm:text-sm font-extrabold text-purple-950 truncate">
                              {deal.car_code ? `[${deal.car_code}] ` : ''}{deal.car_title}
                            </p>
                            <p className="text-xs text-slate-700 font-semibold truncate">
                              ลูกค้า: <strong className="text-slate-950">{deal.customer_name}</strong>{' '}
                              <span className="text-slate-500">({deal.customer_phone})</span>
                                                            {deal.created_at && (
                                <span className="ml-2 text-[11px] text-purple-800 font-bold">
                                  • วันที่: {new Date(deal.created_at).toLocaleDateString('th-TH')}
                                </span>
                              )}

                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st.badge}`}>
                              {st.label}
                            </span>
                            <span className="text-xs font-extrabold text-purple-800 px-1.5">
                              {isExpanded ? '▲' : '▼'}
                            </span>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-purple-200/70 bg-white/60">
                                                      <div className="bg-white rounded-xl p-3 border border-purple-100 text-xs space-y-1">
                              <p>
                                <strong>ลูกค้า:</strong> {deal.customer_name} ({deal.customer_phone})
                                {deal.contact_channel && (
                                  <span className="ml-2 px-2 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold">
                                    {deal.contact_channel}
                                  </span>
                                )}
                              </p>
                              <p>
                                <strong>ราคาขาย:</strong> {formatBaht(deal.selling_price)} บ. •{' '}
                                <strong>ดาวน์:</strong> {formatBaht(deal.down_payment)} บ.
                              </p>
                              <p className="text-slate-700">
                                <strong>เงินจอง:</strong> {formatBaht(deal.booking_fee || 0)} บ. ({deal.booking_status || 'รับจองแล้ว'})
                                {Number(deal.finance_amount) > 0 && (
                                  <> • <strong>ยอดจัด:</strong> {formatBaht(deal.finance_amount)} บ.</>
                                )}
                              </p>
                              {(Number(deal.sub_down) > 0 || Number(deal.finance_com) > 0) && (
                                <p className="text-[11px] text-slate-600">
                                  ซับดาวน์หัก: {formatBaht(deal.sub_down || 0)} บ. • ค่าคอมฯ ไฟแนนซ์: +{formatBaht(deal.finance_com || 0)} บ.
                                </p>
                              )}
                              <p>
                                <strong>ไฟแนนซ์:</strong> {deal.finance_bank || '-'} • <strong>เซลส์:</strong> {deal.sales_person}
                              </p>
                                                            {deal.delivery_date && (
                                <p className="text-emerald-700 font-bold">
                                  ✓ วันที่ส่งมอบจริง: {deal.delivery_date}
                                  {Number(deal.delivery_mileage) > 0 && (
                                    <span className="ml-2 text-purple-900">
                                      • เลขไมล์วันปล่อยรถ: {formatBaht(deal.delivery_mileage)} กม.
                                    </span>
                                  )}
                                </p>
                              )}

                              {deal.note && <p className="text-slate-600">หมายเหตุ: {deal.note}</p>}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                              <select
                                value={deal.deal_status}
                                onChange={(e) => handleUpdateDealStatus(deal.id, e.target.value as DealStatus)}
                                className="flex-1 min-w-[145px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                              >
                                <option value="booked">1. จองรถแล้ว</option>
                                <option value="submitted_finance">2. ยื่นไฟแนนซ์แล้ว</option>
                                <option value="approved">3. ไฟแนนซ์อนุมัติ</option>
                                <option value="delivered">4. ส่งมอบรถเรียบร้อย</option>
                                <option value="cancelled">ยกเลิกเคส / คืนจอง</option>
                              </select>

                              <select
                                value={deal.booking_status || 'รับจองแล้ว'}
                                onChange={(e) => handleUpdateDealBookingStatus(deal.id, e.target.value)}
                                className="px-2 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold"
                              >
                                <option value="รับจองแล้ว">รับจองแล้ว</option>
                                <option value="คืนจอง">คืนจอง</option>
                                <option value="ยึดจอง">ยึดจอง</option>
                              </select>

                              {matchedCar && (
                                <button
                                  type="button"
                                  onClick={() => setViewingDocsCar(matchedCar)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                                    docCount > 0
                                      ? 'bg-indigo-100 hover:bg-indigo-200 text-indigo-900'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  📁 เอกสาร ({docCount})
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleSendDealToQuotation(deal)}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-extrabold cursor-pointer"
                              >
                                📄 ทำใบเสนอราคา
                              </button>

                              <button
                                type="button"
                                onClick={() => handleSendDealToVat(deal)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-extrabold cursor-pointer"
                              >
                                🧾 ออกใบกำกับภาษี
                              </button>

                              <button
                                type="button"
                                onClick={() => handleStartEditDeal(deal)}
                                className="px-2.5 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 text-xs font-extrabold cursor-pointer"
                              >
                                ✏️ แก้ไข
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteDeal(deal.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                              >
                                ลบ
                              </button>
                            </div>

                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
                            

                   </section>
                   )}
                

{/* ==================== หัวข้อ 2.1 สรุปข้อมูลการปล่อยรถ (เวอร์ชันละเอียด Q1-Q4 / YoY) ==================== */}
{activeTab === 'sales_summary' && (() => {
  const isOwner = currentUser.role === 'owner';
  const getDealDateStr = (d: SalesDeal) => d.delivery_date || (d.created_at ? String(d.created_at).slice(0, 10) : '');

   // === ข้อมูลสรุปรายเดือน ปี 2568 (ค.ศ. 2025) ===
  const HISTORICAL_2025_MONTHLY: Record<
    string,
    { count: number; sales: number; expense: number; netCash: number }
  > = {
    '01': { count: 12, sales: 3666000, expense: 10000, netCash: 3676000 }, // ม.ค.
    '02': { count: 10, sales: 3036430, expense: 23000, netCash: 3059430 }, // ก.พ.
    '03': { count: 12, sales: 2895000, expense: 25000, netCash: 2920000 }, // มี.ค.
    '04': { count: 9, sales: 2190000, expense: 13000, netCash: 2203000 },  // เม.ย.
    '05': { count: 8, sales: 2195350, expense: 10000, netCash: 2205350 },  // พ.ค.
    '06': { count: 6, sales: 2245000, expense: 5000, netCash: 2250000 },   // มิ.ย.
    '07': { count: 12, sales: 3378000, expense: 10000, netCash: 3388000 }, // ก.ค.
    '08': { count: 9, sales: 2489000, expense: 15000, netCash: 2504000 },  // ส.ค.
    '09': { count: 14, sales: 4098160, expense: 20000, netCash: 4118160 }, // ก.ย.
    '10': { count: 5, sales: 1429000, expense: 5000, netCash: 1434000 },   // ต.ค.
    '11': { count: 4, sales: 933000, expense: 5000, netCash: 938000 },     // พ.ย.
    '12': { count: 12, sales: 4205938, expense: 4000, netCash: 4209938 },  // ธ.ค.
  };

  const getQuarter = (monthStr: string) => {
    const m = Number(monthStr);
    if (m >= 1 && m <= 3) return 'Q1';
    if (m >= 4 && m <= 6) return 'Q2';
    if (m >= 7 && m <= 9) return 'Q3';
    if (m >= 10 && m <= 12) return 'Q4';
    return '';
  };

  const getHistorical2025Stats = (yearVal: string, periodVal: string) => {
    if (yearVal !== 'all' && yearVal !== '2025') {
      return { count: 0, sales: 0, expense: 0, netCash: 0 };
    }
    const targetMonths = Object.keys(HISTORICAL_2025_MONTHLY).filter((m) => {
      if (periodVal === 'all') return true;
      if (['Q1', 'Q2', 'Q3', 'Q4'].includes(periodVal)) return getQuarter(m) === periodVal;
      return m === periodVal;
    });
    return targetMonths.reduce(
      (acc, m) => {
        const row = HISTORICAL_2025_MONTHLY[m];
        return {
          count: acc.count + row.count,
          sales: acc.sales + row.sales,
          expense: acc.expense + row.expense,
          netCash: acc.netCash + row.netCash,
        };
      },
      { count: 0, sales: 0, expense: 0, netCash: 0 }
    );
  };

  const availableYears = Array.from(
    new Set([
      '2025',
      ...deals.map((d) => getDealDateStr(d).slice(0, 4)).filter((y) => y.length === 4),
    ])
  ).sort((a, b) => b.localeCompare(a));

  const formatMonthThai = (m: string) => {
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    return months[Number(m) - 1] || m;
  };

  const matchYearAndPeriod = (d: SalesDeal, yearVal: string, periodVal: string) => {
    const ds = getDealDateStr(d);
    if (!ds) return yearVal === 'all' && periodVal === 'all';
    const y = ds.slice(0, 4);
    const m = ds.slice(5, 7);
    if (yearVal !== 'all' && y !== yearVal) return false;
    if (periodVal === 'all') return true;
    if (['Q1', 'Q2', 'Q3', 'Q4'].includes(periodVal)) return getQuarter(m) === periodVal;
    return m === periodVal;
  };
  const calcMetrics = (list: SalesDeal[], yearVal = 'all', periodVal = 'all') => {
    const delivered = list.filter((d) => d.deal_status === 'delivered');
    const activeCount = list.filter((d) => ['booked', 'submitted_finance', 'approved'].includes(d.deal_status)).length;
    const hist = getHistorical2025Stats(yearVal, periodVal);

    const totalCount = delivered.length + hist.count;
    const totalSales = delivered.reduce((s, d) => s + (Number(d.selling_price) || 0), 0) + hist.sales;
    const totalDown = delivered.reduce((s, d) => s + (Number(d.down_payment) || 0), 0);

    const netCashIn =
      delivered.reduce((s, d) => {
        const cashPart =
          (Number(d.down_payment) || 0) +
          (Number(d.finance_amount) || 0) +
          (Number(d.finance_com) || 0) -
          (Number(d.sub_down) || 0);
        return s + (cashPart > 0 ? cashPart : Number(d.selling_price) || 0);
      }, 0) + hist.netCash;

    const netProfit = delivered.reduce((s, d) => {
      const codeKey = d.car_code?.trim().toUpperCase() || '';
      const matchedCar = codeKey ? cars.find((c) => c.car_code?.trim().toUpperCase() === codeKey) : null;
      const baseCost = Number(matchedCar?.cost_price) || 0;
      const repairCost = codeKey ? approvedExpenseByCar[codeKey] || 0 : 0;
      const soldPrice = Number(d.selling_price) || Number(matchedCar?.actual_sold_price) || 0;
      const extraNet = (Number(d.finance_com) || 0) - (Number(d.sub_down) || 0);
      return s + (soldPrice - baseCost - repairCost + extraNet);
    }, 0);

    return { delivered, totalCount, activeCount, totalSales, totalDown, netCashIn, netProfit, histExpense: hist.expense };
  };

  const dealsInPeriod = deals.filter((d) => matchYearAndPeriod(d, salesYearFilter, salesPeriodFilter));
  const currentStats = calcMetrics(dealsInPeriod, salesYearFilter, salesPeriodFilter);

  const getPrevFilter = (): { year: string; period: string } | null => {
    if (salesYearFilter === 'all') return null;
    const yNum = Number(salesYearFilter);
    if (salesPeriodFilter === 'all') return { year: String(yNum - 1), period: 'all' };
    if (salesPeriodFilter === 'Q1') return { year: String(yNum - 1), period: 'Q4' };
    if (salesPeriodFilter === 'Q2') return { year: salesYearFilter, period: 'Q1' };
    if (salesPeriodFilter === 'Q3') return { year: salesYearFilter, period: 'Q2' };
    if (salesPeriodFilter === 'Q4') return { year: salesYearFilter, period: 'Q3' };
    const mNum = Number(salesPeriodFilter);
    if (mNum === 1) return { year: String(yNum - 1), period: '12' };
    return { year: salesYearFilter, period: String(mNum - 1).padStart(2, '0') };
  };

  const prevFilter = comparePrevPeriod ? getPrevFilter() : null;
  const prevStats = prevFilter
    ? calcMetrics(
        deals.filter((d) => matchYearAndPeriod(d, prevFilter.year, prevFilter.period)),
        prevFilter.year,
        prevFilter.period
      )
    : null;

  const calcGrowthPct = (curr: number, prev: number) => {
    if (!prev || prev === 0) return curr > 0 ? 100 : 0;
    return Math.round(((curr - prev) / Math.abs(prev)) * 100);
  };

    // === เฟส 3: คำนวณค่าใช้จ่ายส่วนกลาง, ผลงานรายเซลส์ และช่องทางลูกค้า (Marketing ROI) ===
  const getDealProfit = (d: SalesDeal) => {
    const codeKey = d.car_code?.trim().toUpperCase() || '';
    const matchedCar = codeKey ? cars.find((c) => c.car_code?.trim().toUpperCase() === codeKey) : null;
    const baseCost = Number(matchedCar?.cost_price) || 0;
    const repairCost = codeKey ? approvedExpenseByCar[codeKey] || 0 : 0;
    const soldPrice = Number(d.selling_price) || Number(matchedCar?.actual_sold_price) || 0;
    const extraNet = (Number(d.finance_com) || 0) - (Number(d.sub_down) || 0);
    return soldPrice - baseCost - repairCost + extraNet;
  };

  // ค่าใช้จ่ายส่วนกลางในหน้า 3 (รายการที่อนุมัติแล้ว และไม่ได้ผูกกับรหัสรถคันใด)
  const overheadExpenses = expenses.filter((ex) => {
    if (ex.approval_status !== 'approved' || (ex.car_code && ex.car_code.trim() !== '')) return false;
    const ds = ex.expense_date || '';
    if (!ds) return salesYearFilter === 'all' && salesPeriodFilter === 'all';
    const y = ds.slice(0, 4);
    const m = ds.slice(5, 7);
    if (salesYearFilter !== 'all' && y !== salesYearFilter) return false;
    if (salesPeriodFilter === 'all') return true;
    if (['Q1', 'Q2', 'Q3', 'Q4'].includes(salesPeriodFilter)) return getQuarter(m) === salesPeriodFilter;
    return m === salesPeriodFilter;
  });
  const totalOverheadCost = overheadExpenses.reduce((s, ex) => s + (Number(ex.amount) || 0), 0);
  const companyNetProfit = currentStats.netProfit - totalOverheadCost;

  // สรุปผลงานรายเซลส์ (จำนวนคัน, ยอดขาย, กำไรสุทธิ)
  const salesPerfMap = currentStats.delivered.reduce<Record<string, { count: number; sales: number; profit: number }>>(
    (acc, d) => {
      const sp = (d.sales_person || 'ไม่ระบุเซลส์').trim();
      if (!acc[sp]) acc[sp] = { count: 0, sales: 0, profit: 0 };
      acc[sp].count += 1;
      acc[sp].sales += Number(d.selling_price) || 0;
      acc[sp].profit += getDealProfit(d);
      return acc;
    },
    {}
  );

  // วิเคราะห์ช่องทางการตลาด (Marketing ROI)
  const marketingRoiMap = currentStats.delivered.reduce<Record<string, { count: number; sales: number }>>(
    (acc, d) => {
      const matchedLead = crmLeads.find(
        (l) =>
          (l.customer_phone && d.customer_phone && l.customer_phone.trim() === d.customer_phone.trim()) ||
          (l.customer_name && d.customer_name && l.customer_name.trim() === d.customer_name.trim())
      );
      const ch = d.contact_channel || matchedLead?.contact_channel || 'ไม่ระบุช่องทาง';
      if (!acc[ch]) acc[ch] = { count: 0, sales: 0 };
      acc[ch].count += 1;
      acc[ch].sales += Number(d.selling_price) || 0;
      return acc;
    },
    {}
  );

  const uniqueSalesPersons = Array.from(
    new Set(deals.map((d) => (d.sales_person || '').trim()).filter(Boolean))
  );

  const filteredCustomers = dealsInPeriod.filter((d) => {
    const matchSales = salesPersonFilter === 'all' || (d.sales_person || '').trim() === salesPersonFilter;
    const q = customerSearch.trim().toLowerCase();
    if (!q) return matchSales;
    const searchable = [d.customer_name, d.customer_phone, d.car_code, d.car_title, d.sales_person, d.finance_bank]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return matchSales && searchable.includes(q);
  });

  const handleExportSalesCSV = () => {
    const headers = [
      'วันที่ส่งมอบ/บันทึก', 'ชื่อลูกค้า', 'เบอร์โทร', 'รหัสรถ', 'รุ่นรถยนต์',
      'ราคาขาย', 'เงินดาวน์', 'ยอดจัดไฟแนนซ์', 'เงินเข้าบัญชีสุทธิ', 'เซลส์', 'สถานะ', 'โอนเล่ม', 'ไฟแนนซ์โอนครบ', 'จ่ายค่าคอมฯ'
    ];
    const rows = filteredCustomers.map((d) => {
      const st = DEAL_STATUS_MAP[d.deal_status] || DEAL_STATUS_MAP.booked;
      const netCash = (Number(d.down_payment) || 0) + (Number(d.finance_amount) || 0) + (Number(d.finance_com) || 0) - (Number(d.sub_down) || 0);
      return [
        getDealDateStr(d) || '-', d.customer_name || '', d.customer_phone || '', d.car_code || '',
        d.car_title || '', Number(d.selling_price) || 0, Number(d.down_payment) || 0,
        Number(d.finance_amount) || 0, netCash > 0 ? netCash : Number(d.selling_price) || 0,
        d.sales_person || '', st.label,
        d.is_transferred ? 'เรียบร้อย' : 'รอดำเนินการ',
        d.is_finance_paid ? 'ครบแล้ว' : 'รอโอน',
        d.is_com_paid ? 'จ่ายแล้ว' : 'รอจ่าย'
      ];
    });
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `รายงานปล่อยรถ_${salesYearFilter}_${salesPeriodFilter}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderGrowthBadge = (curr: number, prev?: number) => {
    if (!prevFilter || prev === undefined) return null;
    const pct = calcGrowthPct(curr, prev);
    const isUp = pct >= 0;
    return (
      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isUp ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}`}>
        {isUp ? '▲ +' : '▼ '}{pct}% เทียบช่วงก่อน
      </span>
    );
  };

  return (
    <div className="bg-white rounded-3xl border border-purple-200 p-5 sm:p-6 shadow-sm space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-purple-950">
            2.1 สรุปข้อมูลการปล่อยรถ & ผลประกอบการ (Q1–Q4 / รายปี)
          </h3>
          <p className="text-xs text-slate-500">
            คำนวณจากเคสที่ส่งมอบสำเร็จ • หักต้นทุนรับเข้าและค่าเก็บงานอัตโนมัติ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <select
            value={salesYearFilter}
            onChange={(e) => setSalesYearFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-purple-300 bg-purple-50 text-xs font-extrabold text-purple-950"
          >
            <option value="all">ทุกปี (พ.ศ.)</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>ปี พ.ศ. {Number(y) + 543}</option>
            ))}
          </select>

          <select
            value={salesPeriodFilter}
            onChange={(e) => setSalesPeriodFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
          >
            <option value="all">ทั้งปี (ทุกช่วงเวลา)</option>
            <optgroup label="รายไตรมาส (Q1–Q4)">
              <option value="Q1">ไตรมาส 1 (Q1: ม.ค.–มี.ค.)</option>
              <option value="Q2">ไตรมาส 2 (Q2: เม.ย.–มิ.ย.)</option>
              <option value="Q3">ไตรมาส 3 (Q3: ก.ค.–ก.ย.)</option>
              <option value="Q4">ไตรมาส 4 (Q4: ต.ค.–ธ.ค.)</option>
            </optgroup>
            <optgroup label="รายเดือน">
              {['01','02','03','04','05','06','07','08','09','10','11','12'].map((m) => (
                <option key={m} value={m}>เดือน{formatMonthThai(m)}</option>
              ))}
            </optgroup>
          </select>

          <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={comparePrevPeriod}
              onChange={(e) => setComparePrevPeriod(e.target.checked)}
              className="accent-purple-900"
            />
            เทียบช่วงก่อนหน้า
          </label>

          <button
            type="button"
            onClick={handleExportSalesCSV}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            Export CSV
          </button>
          <button
  type="button"
  onClick={() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const periodLabel =
      salesYearFilter === 'all'
        ? 'ทุกปี (พ.ศ.)'
        : `ปี พ.ศ. ${Number(salesYearFilter) + 543} (${salesPeriodFilter === 'all' ? 'ทั้งปี' : salesPeriodFilter})`;

    setPrintDoc({
      doc_type: 'sales_summary_report',
      doc_number: `SALES-${todayStr}`,
      doc_date: new Date().toLocaleDateString('th-TH'),
      period_label: periodLabel,
      is_owner: isOwner,
      summary_stats: {
        totalCount: currentStats.totalCount,
        totalSales: currentStats.totalSales,
        netCashIn: currentStats.netCashIn,
        netProfit: currentStats.netProfit,
        totalOverheadCost,
        companyNetProfit,
      },
      sales_customers: filteredCustomers,
    } as any);
  }}
  className="px-3.5 py-2 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold cursor-pointer"
>
  พิมพ์ PDF
</button>

        </div>
      </div>

                 {/* การ์ดสรุป 4 ใบ (พร้อมยอดเฉลี่ยต่อคัน) */}
      {(() => {
        const deliveredCount = currentStats.totalCount;
        const avgSalesPerCar = deliveredCount > 0 ? Math.round(currentStats.totalSales / deliveredCount) : 0;
        const avgProfitPerCar = currentStats.delivered.length > 0 ? Math.round(currentStats.netProfit / currentStats.delivered.length) : 0;

        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
              <p className="text-xs font-bold text-emerald-700">ปล่อยรถสำเร็จ (คัน)</p>
              <p className="text-2xl font-black text-emerald-950 mt-1">{deliveredCount} คัน</p>
              {renderGrowthBadge(deliveredCount, prevStats?.totalCount)}
            </div>

            <div className="rounded-2xl bg-purple-50 border border-purple-200 p-4">
              <p className="text-xs font-bold text-purple-700">ยอดขายปล่อยรถรวม</p>
              <p className="text-xl font-black text-purple-950 mt-1">{formatBaht(currentStats.totalSales)} บ.</p>
              <p className="text-[11px] font-bold text-purple-800 mt-0.5">
                เฉลี่ย {formatBaht(avgSalesPerCar)} บ./คัน
              </p>
              {renderGrowthBadge(currentStats.totalSales, prevStats?.totalSales)}
            </div>

            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4">
              <p className="text-xs font-bold text-sky-700">เงินเข้าบัญชีสุทธิ (Net Cash In)</p>
              <p className="text-xl font-black text-sky-950 mt-1">{formatBaht(currentStats.netCashIn)} บ.</p>
              {renderGrowthBadge(currentStats.netCashIn, prevStats?.netCashIn)}
            </div>

            {isOwner ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
                <p className="text-xs font-bold text-amber-800">กำไรสุทธิรวม (หลังหักทุน+ซ่อม)</p>
                <p className={`text-xl font-black mt-1 ${currentStats.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {currentStats.netProfit >= 0 ? '+' : ''}{formatBaht(currentStats.netProfit)} บ.
                </p>
                <p className="text-[11px] font-bold text-amber-900 mt-0.5">
                  กำไรเฉลี่ย {formatBaht(avgProfitPerCar)} บ./คัน
                </p>
                {renderGrowthBadge(currentStats.netProfit, prevStats?.netProfit)}
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
                <p className="text-xs font-bold text-amber-800">เคสรอส่งมอบ / จัดไฟแนนซ์</p>
                <p className="text-2xl font-black text-amber-950 mt-1">{currentStats.activeCount} เคส</p>
              </div>
            )}
          </div>
        );
      })()}

      {/* ตารางเปรียบเทียบ Q1-Q4 และ YoY */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 overflow-hidden">
          <div className="bg-purple-950 text-white px-4 py-2.5 text-xs font-extrabold">
            สรุปผลประกอบการรายไตรมาส (Q1–Q4) {salesYearFilter !== 'all' ? `ปี พ.ศ. ${Number(salesYearFilter) + 543}` : '(ทุกปีรวม)'}
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b">
                <th className="p-2.5">ไตรมาส</th>
                <th className="p-2.5 text-center">จำนวน</th>
                <th className="p-2.5 text-right">ยอดขาย</th>
                <th className="p-2.5 text-right">เงินเข้าบัญชี</th>
                {isOwner && <th className="p-2.5 text-right">กำไรสุทธิ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => {
                const qDeals = deals.filter((d) => matchYearAndPeriod(d, salesYearFilter, q));
                const qStats = calcMetrics(qDeals, salesYearFilter, q);
                return (
                  <tr key={q} className="hover:bg-purple-50/40">
                    <td className="p-2.5 font-extrabold text-purple-950">{q}</td>
                    <td className="p-2.5 text-center font-bold">{qStats.totalCount} คัน</td>
                    <td className="p-2.5 text-right">{formatBaht(qStats.totalSales)}</td>
                    <td className="p-2.5 text-right text-sky-800 font-semibold">{formatBaht(qStats.netCashIn)}</td>
                    {isOwner && (
                      <td className={`p-2.5 text-right font-extrabold ${qStats.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {formatBaht(qStats.netProfit)}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* ตารางเปรียบเทียบรายปี (YoY) */}
        <div className="rounded-2xl border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 text-white px-4 py-2.5 text-xs font-extrabold">
            ตารางเปรียบเทียบรายปี (YoY)
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b">
                <th className="p-2.5">ปี (พ.ศ.)</th>
                <th className="p-2.5 text-center">จำนวน</th>
                <th className="p-2.5 text-right">ยอดขาย</th>
                <th className="p-2.5 text-right">เงินเข้าบัญชี</th>
                {isOwner && <th className="p-2.5 text-right">กำไรสุทธิ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(availableYears.length > 0 ? availableYears.slice(0, 4) : [String(new Date().getFullYear())]).map((yr) => {
                const yStats = calcMetrics(deals.filter((d) => matchYearAndPeriod(d, yr, 'all')), yr, 'all');
                return (
                  <tr key={yr} className="hover:bg-slate-50">
                    <td className="p-2.5 font-extrabold text-slate-900">พ.ศ. {Number(yr) + 543}</td>
                    <td className="p-2.5 text-center font-bold">{yStats.totalCount} คัน</td>
                    <td className="p-2.5 text-right">{formatBaht(yStats.totalSales)}</td>
                    <td className="p-2.5 text-right text-sky-800 font-semibold">{formatBaht(yStats.netCashIn)}</td>
                    {isOwner && (
                      <td className={`p-2.5 text-right font-extrabold ${yStats.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {formatBaht(yStats.netProfit)}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* === เฟส 3: สรุปกำไรสุทธิบริษัท + ผลงานรายเซลส์ + ช่องทางการตลาด (Marketing ROI) === */}
      {isOwner && (
        <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-purple-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold text-purple-950">
              สรุปกำไรสุทธิบริษัท (Company Net Profit — หักค่าใช้จ่ายส่วนกลางจากหน้า 3)
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              กำไรขั้นต้นจากการขายรถ ({formatBaht(currentStats.netProfit)} บ.) − ค่าใช้จ่ายส่วนกลางที่ไม่ผูกตัวรถ ({formatBaht(totalOverheadCost)} บ.)
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] font-bold text-slate-500">กำไรสุทธิบริษัทคงเหลือ</p>
            <p className={`text-2xl font-black ${companyNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              {companyNetProfit >= 0 ? '+' : ''}{formatBaht(companyNetProfit)} บ.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ตารางสรุปผลงานรายเซลส์ */}
        <div className="rounded-2xl border border-slate-200 overflow-hidden">
          <div className="bg-indigo-950 text-white px-4 py-2.5 text-xs font-extrabold">
            สรุปผลงานรายเซลส์ (จำนวนปล่อยรถ / ยอดขาย / กำไร)
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b">
                <th className="p-2.5">เซลส์ผู้ดูแล</th>
                <th className="p-2.5 text-center">ปล่อยสำเร็จ</th>
                <th className="p-2.5 text-right">ยอดขายรวม</th>
                {isOwner && <th className="p-2.5 text-right">กำไรสุทธิ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.keys(salesPerfMap).length === 0 ? (
                <tr>
                  <td colSpan={isOwner ? 4 : 3} className="p-4 text-center text-slate-400">
                    ยังไม่มีข้อมูลการส่งมอบในช่วงเวลานี้
                  </td>
                </tr>
              ) : (
                Object.entries(salesPerfMap)
                  .sort((a, b) => b[1].count - a[1].count)
                  .map(([spName, info]) => (
                    <tr key={spName} className="hover:bg-indigo-50/40">
                      <td className="p-2.5 font-extrabold text-indigo-950">{spName}</td>
                      <td className="p-2.5 text-center font-bold">{info.count} คัน</td>
                      <td className="p-2.5 text-right">{formatBaht(info.sales)} บ.</td>
                      {isOwner && (
                        <td className={`p-2.5 text-right font-extrabold ${info.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {formatBaht(info.profit)} บ.
                        </td>
                      )}
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>

        {/* ตารางวิเคราะห์ช่องทางลูกค้า (Marketing ROI) */}
        <div className="rounded-2xl border border-slate-200 overflow-hidden">
          <div className="bg-sky-950 text-white px-4 py-2.5 text-xs font-extrabold">
            วิเคราะห์ช่องทางลูกค้า (Marketing ROI)
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b">
                <th className="p-2.5">ช่องทางการติดต่อ</th>
                <th className="p-2.5 text-center">ปิดการขาย</th>
                <th className="p-2.5 text-center">สัดส่วน</th>
                <th className="p-2.5 text-right">ยอดขายรวม</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.keys(marketingRoiMap).length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-400">
                    ยังไม่มีข้อมูลช่องทางลูกค้าในช่วงเวลานี้
                  </td>
                </tr>
              ) : (
                Object.entries(marketingRoiMap)
                  .sort((a, b) => b[1].count - a[1].count)
                  .map(([chName, info]) => {
                    const pct = currentStats.delivered.length > 0
                      ? Math.round((info.count / currentStats.delivered.length) * 100)
                      : 0;
                    return (
                      <tr key={chName} className="hover:bg-sky-50/40">
                        <td className="p-2.5 font-extrabold text-sky-950">{chName}</td>
                        <td className="p-2.5 text-center font-bold">{info.count} คัน</td>
                        <td className="p-2.5 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-bold">
                            {pct}%
                          </span>
                        </td>
                        <td className="p-2.5 text-right font-semibold">{formatBaht(info.sales)} บ.</td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* ตารางสรุปยอดจัดไฟแนนซ์ & ค่าคอมฯ แยกตามธนาคาร */}
      {(() => {
        const bankSummaryMap = currentStats.delivered.reduce<
          Record<string, { count: number; financeTotal: number; comTotal: number; salesTotal: number }>
        >((acc, d) => {
          const bankName = (d.finance_bank || 'ไม่ระบุธนาคาร').trim();
          if (!acc[bankName]) acc[bankName] = { count: 0, financeTotal: 0, comTotal: 0, salesTotal: 0 };
          acc[bankName].count += 1;
          acc[bankName].financeTotal += Number(d.finance_amount) || 0;
          acc[bankName].comTotal += Number(d.finance_com) || 0;
          acc[bankName].salesTotal += Number(d.selling_price) || 0;
          return acc;
        }, {});

        const bankEntries = Object.entries(bankSummaryMap).sort((a, b) => b[1].count - a[1].count);

        return (
          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            <div className="bg-emerald-950 text-white px-4 py-2.5 text-xs font-extrabold">
              สรุปยอดจัดไฟแนนซ์ & ค่าคอมมิชชัน แยกตามธนาคาร / ประเภทการซื้อ
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b">
                    <th className="p-2.5">ธนาคาร / ประเภทการซื้อ</th>
                    <th className="p-2.5 text-center">จำนวนเคส</th>
                    <th className="p-2.5 text-right">ยอดขายรวม</th>
                    <th className="p-2.5 text-right">ยอดจัดไฟแนนซ์รวม</th>
                    {isOwner && <th className="p-2.5 text-right">ค่าคอมฯ ไฟแนนซ์รับ</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bankEntries.length === 0 ? (
                    <tr>
                      <td colSpan={isOwner ? 5 : 4} className="p-4 text-center text-slate-400">
                        ยังไม่มีข้อมูลการส่งมอบในช่วงเวลานี้
                      </td>
                    </tr>
                  ) : (
                    bankEntries.map(([bName, info]) => (
                      <tr key={bName} className="hover:bg-emerald-50/40">
                        <td className="p-2.5 font-extrabold text-emerald-950">{bName}</td>
                        <td className="p-2.5 text-center font-bold">{info.count} คัน</td>
                        <td className="p-2.5 text-right">{formatBaht(info.salesTotal)} บ.</td>
                        <td className="p-2.5 text-right text-sky-800 font-semibold">
                          {info.financeTotal > 0 ? `${formatBaht(info.financeTotal)} บ.` : '-'}
                        </td>
                        {isOwner && (
                          <td className="p-2.5 text-right font-extrabold text-emerald-700">
                            {info.comTotal > 0 ? `+${formatBaht(info.comTotal)} บ.` : '-'}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}


      {/* ช่องค้นหา + กรองเซลส์ */}
      <div className="flex flex-col sm:flex-row gap-2.5 print:hidden">
        <input
          type="text"
          value={customerSearch}
          onChange={(e) => setCustomerSearch(e.target.value)}
          placeholder="ค้นหาชื่อลูกค้า, เบอร์โทร, รหัสรถ, รุ่นรถ, ไฟแนนซ์..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
        />
        <select
          value={salesPersonFilter}
          onChange={(e) => setSalesPersonFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
        >
          <option value="all">เซลส์ทั้งหมด ({dealsInPeriod.length})</option>
          {uniqueSalesPersons.map((sp) => (
            <option key={sp} value={sp}>เซลส์: {sp}</option>
          ))}
        </select>
      </div>

      {/* ตารางรายการ + Checklist หลังปล่อยรถ 3 รายการ */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-purple-950 text-white">
              <th className="py-2.5 px-3 font-bold">วันที่ / ลูกค้า</th>
              <th className="py-2.5 px-3 font-bold">รหัส / รุ่นรถยนต์</th>
              <th className="py-2.5 px-3 font-bold text-right">ราคาขาย / เงินเข้าบัญชี</th>
              <th className="py-2.5 px-3 font-bold">ไฟแนนซ์ / เซลส์</th>
              <th className="py-2.5 px-3 font-bold text-center">สถานะ</th>
              <th className="py-2.5 px-3 font-bold text-center">Checklist หลังปล่อยรถ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  ไม่พบข้อมูลลูกค้าในช่วงเวลาที่เลือก
                </td>
              </tr>
            ) : (
              filteredCustomers.map((d) => {
                const st = DEAL_STATUS_MAP[d.deal_status] || DEAL_STATUS_MAP.booked;
                const dateLabel = getDealDateStr(d) || '-';
                const netCash = (Number(d.down_payment) || 0) + (Number(d.finance_amount) || 0) + (Number(d.finance_com) || 0) - (Number(d.sub_down) || 0);
                return (
                  <tr key={d.id} className="hover:bg-purple-50/40">
                    <td className="py-2.5 px-3">
                      <p className="text-[10px] font-semibold text-slate-400">{dateLabel}</p>
                      <p className="font-bold text-slate-900">{d.customer_name}</p>
                      <p className="text-[11px] text-slate-500">{d.customer_phone || '-'}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-bold text-purple-950">
                        {d.car_code ? `[${d.car_code}] ` : ''}{d.car_title}
                      </p>
                      {d.note && <p className="text-[11px] text-slate-500">หมายเหตุ: {d.note}</p>}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <p className="font-bold text-slate-900">{formatBaht(d.selling_price)} บ.</p>
                      <p className="text-[11px] font-semibold text-sky-700">
                        เข้าบัญชี: {formatBaht(netCash > 0 ? netCash : d.selling_price)} บ.
                      </p>
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="text-slate-700">{d.finance_bank || '-'}</p>
                      <p className="text-[11px] font-bold text-purple-800">เซลส์: {d.sales_person || '-'}</p>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st.badge}`}>
                        {st.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleDealChecklist(d.id, 'is_transferred', Boolean(d.is_transferred))}
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                            d.is_transferred
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {d.is_transferred ? '✓ โอนเล่มแล้ว' : 'โอนเล่ม'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleDealChecklist(d.id, 'is_finance_paid', Boolean(d.is_finance_paid))}
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                            d.is_finance_paid
                              ? 'bg-sky-100 text-sky-800 border-sky-300'
                              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {d.is_finance_paid ? '✓ ไฟแนนซ์โอนครบ' : 'เงินไฟแนนซ์'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleDealChecklist(d.id, 'is_com_paid', Boolean(d.is_com_paid))}
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                            d.is_com_paid
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {d.is_com_paid ? '✓ จ่ายค่าคอมฯ แล้ว' : 'ค่าคอมฯ'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
})()}


{/* ==================== หัวข้อ 2.2 ลูกค้า & การติดตาม (CRM) ==================== */}
{activeTab === 'crm_leads' && (() => {
  const nextCodePreview = getNextCustomerCode();

  const LEAD_STATUS_OPTIONS: { value: CrmLeadItem['lead_status']; label: string; badge: string }[] = [
    { value: 'new', label: 'ใหม่', badge: 'bg-sky-100 text-sky-800 border-sky-300' },
    { value: 'following', label: 'กำลังติดตาม', badge: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
    { value: 'appointment', label: 'นัดดูรถ/ทดลองขับ', badge: 'bg-amber-100 text-amber-800 border-amber-300' },
    { value: 'waiting_finance', label: 'รอผลไฟแนนซ์', badge: 'bg-orange-100 text-orange-800 border-orange-300' },
        { value: 'considering', label: 'ขอตัดสินใจก่อน', badge: 'bg-purple-100 text-purple-800 border-purple-300' },

    { value: 'closed', label: 'ปิดการขาย', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    { value: 'not_interested', label: 'ไม่สนใจ', badge: 'bg-slate-200 text-slate-700 border-slate-300' },
  ];

  const getFollowupAlert = (nextDate: string | null, status: CrmLeadItem['lead_status']) => {
    if (!nextDate || status === 'closed' || status === 'not_interested') {
      return { text: '-', className: 'text-slate-400 font-normal' };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(nextDate);
    target.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { text: 'เลยนัดติดตาม', className: 'text-rose-600 font-extrabold' };
    if (diffDays === 0) return { text: 'นัดติดตามวันนี้', className: 'text-amber-600 font-extrabold' };
    if (diffDays <= 3) return { text: 'ภายใน 3 วัน', className: 'text-sky-600 font-bold' };
    return { text: `อีก ${diffDays} วัน`, className: 'text-slate-500 font-medium' };
  };

  const filteredLeads = crmLeads.filter((item) => {
    const matchStatus = leadStatusFilter === 'all' || item.lead_status === leadStatusFilter;
    const matchChannel = leadChannelFilter === 'all' || item.contact_channel === leadChannelFilter;
    const q = leadSearch.trim().toLowerCase();
    if (!q) return matchStatus && matchChannel;
    const hay = [
      item.customer_code, item.customer_name, item.customer_phone,
      item.contact_channel, item.interested_car, item.sales_person, item.note,
    ].filter(Boolean).join(' ').toLowerCase();
    return matchStatus && matchChannel && hay.includes(q);
  });

  return (
    <div className="bg-white rounded-3xl border border-purple-200 p-5 sm:p-6 shadow-sm space-y-5">
           {/* ฟังก์ชัน Export Excel (.csv) สำหรับหน้า 2.2 */}
      {(() => {
        const handleExportLeadsCSV = () => {
          const headers = [
            'รหัสลูกค้า', 'วันที่ติดต่อ', 'ช่องทาง', 'ชื่อ-นามสกุล', 'เบอร์โทร',
            'รุ่นที่สนใจ', 'งบประมาณ (บาท)', 'สถานะลูกค้า', 'พนักงานดูแล',
            'นัดติดตาม', 'หมายเหตุ',
          ];
          const rows = filteredLeads.map((l) => {
            const st = LEAD_STATUS_OPTIONS.find((s) => s.value === l.lead_status);
            const dateStr = l.contact_date ? new Date(l.contact_date).toLocaleDateString('th-TH') : '-';
            const nextStr = l.next_followup_date ? new Date(l.next_followup_date).toLocaleDateString('th-TH') : '-';
            return [
              l.customer_code, dateStr, l.contact_channel || '', l.customer_name || '',
              l.customer_phone || '', l.interested_car || '', Number(l.budget) || 0,
              st?.label || l.lead_status, l.sales_person || '', nextStr, l.note || '',
            ];
          });
          const escapeCsv = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
          const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.setAttribute('download', `รายการติดตามลูกค้า_CRM_${new Date().toISOString().slice(0, 10)}.csv`);
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        };

        return (
          <div className="rounded-2xl bg-slate-900 text-white px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">2.2 ลูกค้า &amp; การติดตาม (CRM)</h3>
              <p className="text-xs text-slate-300">
                รหัสถัดไป (แนะนำ): <span className="text-amber-300 font-black">{nextCodePreview}</span> • ทั้งหมด {crmLeads.length} รายการ
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleExportLeadsCSV}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                Export Excel (.csv)
              </button>
              <button
  type="button"
  onClick={() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setPrintDoc({
      doc_type: 'crm_report',
      doc_number: `CRM-${todayStr}`,
      doc_date: new Date().toLocaleDateString('th-TH'),
      crm_leads: filteredLeads,
    } as any);
  }}
  className="px-3.5 py-2 rounded-xl bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold shadow-xs transition cursor-pointer"
>
  พิมพ์รายงาน / PDF
</button>

            </div>
          </div>
        );
      })()}

      {/* แถบสรุปสถิติลูกค้า & คิวติดตามด่วน (CRM Summary Cards) */}
      {(() => {
        const todayStr = new Date().toISOString().slice(0, 10);
        const newTodayCount = crmLeads.filter((l) => l.contact_date === todayStr).length;
        const urgentFollowupCount = crmLeads.filter((l) => {
          if (!l.next_followup_date || l.lead_status === 'closed' || l.lead_status === 'not_interested') return false;
          return l.next_followup_date <= todayStr;
        }).length;
        const closedCount = crmLeads.filter((l) => l.lead_status === 'closed').length;
        const conversionRate = crmLeads.length > 0 ? Math.round((closedCount / crmLeads.length) * 100) : 0;

        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4">
              <p className="text-xs font-bold text-sky-700">ลูกค้าติดต่อใหม่วันนี้</p>
              <p className="text-2xl font-black text-sky-950 mt-1">{newTodayCount} ราย</p>
              <p className="text-[11px] font-semibold text-sky-800 mt-0.5">
                จากลูกค้าทั้งหมด {crmLeads.length} ราย
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${urgentFollowupCount > 0 ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-200'}`}>
              <p className={`text-xs font-bold ${urgentFollowupCount > 0 ? 'text-rose-700' : 'text-slate-600'}`}>
                ต้องติดตามด่วน (วันนี้ / เลยกำหนด)
              </p>
              <p className={`text-2xl font-black mt-1 ${urgentFollowupCount > 0 ? 'text-rose-700' : 'text-slate-800'}`}>
                {urgentFollowupCount} ราย
              </p>
              <p className={`text-[11px] font-bold mt-0.5 ${urgentFollowupCount > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                {urgentFollowupCount > 0 ? '⚠️ รีบติดต่อกลับลูกค้าทันที' : '✓ ไม่มีคิวติดตามค้าง'}
              </p>
            </div>

            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
              <p className="text-xs font-bold text-emerald-700">ปิดการขายสำเร็จ (CRM)</p>
              <p className="text-2xl font-black text-emerald-950 mt-1">{closedCount} ราย</p>
              <p className="text-[11px] font-semibold text-emerald-800 mt-0.5">
                พร้อมส่งข้อมูลไปหน้างานขาย
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
              <p className="text-xs font-bold text-amber-800">อัตราปิดการขาย (Conversion)</p>
              <p className="text-2xl font-black text-amber-950 mt-1">{conversionRate}%</p>
              <p className="text-[11px] font-semibold text-amber-900 mt-0.5">
                เทียบจากยอดลูกค้าทักทั้งหมด
              </p>
            </div>
          </div>
        );
      })()}

      {/* ฟอร์มเพิ่มรายชื่อลูกค้าใหม่ (รวมช่องทางการติดต่อ) */}
      <form onSubmit={handleAddCrmLead} className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 space-y-3">
        <p className="text-xs font-extrabold text-sky-950">+ บันทึกลูกค้าใหม่เข้าระบบติดตาม (รหัส {nextCodePreview})</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select value={newLeadChannel} onChange={(e) => setNewLeadChannel(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold">
            <option value="Facebook">ช่องทาง: Facebook</option>
            <option value="LINE">ช่องทาง: LINE</option>
            <option value="TikTok">ช่องทาง: TikTok</option>
            <option value="โทรศัพท์">ช่องทาง: โทรศัพท์</option>
            <option value="Walk-in หน้าร้าน">ช่องทาง: Walk-in หน้าร้าน</option>
              <option value="One2Car (วันทูคาร์)">One2Car (วันทูคาร์)</option>
    <option value="TaladROD (ตลาดรถ)">TaladROD (ตลาดรถ)</option>

            <option value="อื่นๆ">ช่องทาง: อื่นๆ</option>
          </select>
          <input type="text" required value={newLeadName} onChange={(e) => setNewLeadName(e.target.value)} placeholder="ชื่อ-นามสกุลลูกค้า *" className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
          <input type="text" value={newLeadPhone} onChange={(e) => setNewLeadPhone(e.target.value)} placeholder="เบอร์โทรศัพท์" className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
          <input type="text" value={newLeadCar} onChange={(e) => setNewLeadCar(e.target.value)} placeholder="รุ่นรถที่สนใจ (เช่น Yaris Ativ)" className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
          <input type="number" value={newLeadBudget} onChange={(e) => setNewLeadBudget(e.target.value)} placeholder="งบประมาณ / ราคาเสนอ (บาท)" className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
          <select value={newLeadStatus} onChange={(e) => setNewLeadStatus(e.target.value as CrmLeadItem['lead_status'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold">
            {LEAD_STATUS_OPTIONS.map((st) => (<option key={st.value} value={st.value}>สถานะ: {st.label}</option>))}
          </select>
          <input type="text" value={newLeadSales} onChange={(e) => setNewLeadSales(e.target.value)} placeholder={`พนักงานดูแล (ค่าเริ่มต้น: ${currentUser?.name || 'ระบุชื่อ'})`} className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
          <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-300">
            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">นัดติดตาม:</span>
            <input type="date" value={newLeadNextDate} onChange={(e) => setNewLeadNextDate(e.target.value)} className="w-full text-xs bg-transparent focus:outline-none" />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input type="text" value={newLeadNote} onChange={(e) => setNewLeadNote(e.target.value)} placeholder="หมายเหตุ (เช่น นัดดูรถที่ร้าน, ส่งรูปรถ/ตารางผ่อนให้แล้ว...)" className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
          <button type="submit" className="px-5 py-2 rounded-xl bg-sky-800 hover:bg-sky-900 text-white text-xs font-extrabold cursor-pointer">
            + เพิ่มลูกค้า ({nextCodePreview})
          </button>
        </div>
      </form>
      {/* ช่องค้นหาและตัวกรองข้อมูลลูกค้า */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={leadSearch}
          onChange={(e) => setLeadSearch(e.target.value)}
          placeholder="ค้นหารหัสลูกค้า (CU...), ชื่อ-นามสกุล, เบอร์โทร, รุ่นรถ, พนักงานดูแล, หมายเหตุ..."
          className="flex-1 px-4 py-2 rounded-xl border border-slate-300 text-xs"
        />
        <select value={leadChannelFilter} onChange={(e) => setLeadChannelFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold">
          <option value="all">ทุกช่องทางติดต่อ</option>
          <option value="Facebook">Facebook</option>
          <option value="LINE">LINE</option>
          <option value="TikTok">TikTok</option>
          <option value="โทรศัพท์">โทรศัพท์</option>
          <option value="Walk-in หน้าร้าน">Walk-in หน้าร้าน</option>
              <option value="One2Car (วันทูคาร์)">One2Car (วันทูคาร์)</option>
    <option value="TaladROD (ตลาดรถ)">TaladROD (ตลาดรถ)</option>

          <option value="อื่นๆ">อื่นๆ</option>
        </select>
        <select value={leadStatusFilter} onChange={(e) => setLeadStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold">
          <option value="all">ทุกสถานะลูกค้า ({crmLeads.length})</option>
          {LEAD_STATUS_OPTIONS.map((st) => (<option key={st.value} value={st.value}>{st.label}</option>))}
        </select>
      </div>

      {/* ตารางลูกค้า & การติดตาม (หัวสีน้ำเงิน = กรอกข้อมูล / หัวสีทอง = ระบบคำนวณอัตโนมัติ) */}
      <div className="overflow-x-auto rounded-2xl border border-slate-300">
        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
          <thead>
            <tr>
              <th colSpan={9} className="bg-sky-950 text-sky-200 text-[11px] font-bold px-3 py-1.5 border-r border-slate-700">
                ข้อมูลลูกค้าและการติดตาม (แก้ไขสถานะ / นัดติดตามในตารางได้ทันที)
              </th>
              <th colSpan={4} className="bg-amber-500 text-slate-950 text-[11px] font-extrabold px-3 py-1.5 text-center">
                อัตโนมัติ
              </th>
            </tr>
            <tr className="text-[11px]">
              <th className="bg-sky-900 text-white py-2.5 px-3 font-bold">รหัสลูกค้า *</th>
              <th className="bg-sky-900 text-white py-2.5 px-3 font-bold">วันที่ติดต่อ</th>
              <th className="bg-sky-900 text-white py-2.5 px-3 font-bold">ช่องทาง</th>
              <th className="bg-sky-900 text-white py-2.5 px-3 font-bold">ชื่อ-นามสกุล *</th>
              <th className="bg-sky-900 text-white py-2.5 px-3 font-bold">รุ่นสนใจ / งบ</th>
              <th className="bg-sky-900 text-white py-2.5 px-3 font-bold">สถานะลูกค้า</th>
              <th className="bg-sky-900 text-white py-2.5 px-3 font-bold">พนักงานดูแล</th>
              <th className="bg-sky-900 text-white py-2.5 px-3 font-bold">นัดติดตาม</th>
<th className="bg-sky-900 text-white py-2.5 px-3 font-bold border-r border-slate-700">หมายเหตุ / จัดการ</th>

              <th className="bg-amber-400 text-slate-950 py-2.5 px-2.5 font-extrabold text-center">ซื้อแล้ว (คัน)</th>
              <th className="bg-amber-400 text-slate-950 py-2.5 px-3 font-extrabold text-right">ยอดซื้อรวม</th>
              <th className="bg-amber-400 text-slate-950 py-2.5 px-3 font-extrabold text-right">ยอดค้างชำระ</th>
              <th className="bg-amber-400 text-slate-950 py-2.5 px-3 font-extrabold text-center">แจ้งเตือนติดตาม</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredLeads.length === 0 ? (
              <tr>
                <td colSpan={13} className="py-8 text-center text-slate-400">
                  ยังไม่มีข้อมูลลูกค้าในรายการที่ค้นหา
                </td>
              </tr>
            ) : (
              filteredLeads.map((lead) => {
                const stObj = LEAD_STATUS_OPTIONS.find((s) => s.value === lead.lead_status) || LEAD_STATUS_OPTIONS[0];
                const alertInfo = getFollowupAlert(lead.next_followup_date, lead.lead_status);
                const dateStr = lead.contact_date ? new Date(lead.contact_date).toLocaleDateString('th-TH') : '-';
                const matchedDeals = deals.filter((d) =>
                  (lead.customer_phone && d.customer_phone === lead.customer_phone) ||
                  (lead.customer_name && d.customer_name.trim() === lead.customer_name.trim())
                );
                const deliveredMatched = matchedDeals.filter((d) => d.deal_status === 'delivered');
                const boughtCount = deliveredMatched.length > 0 ? deliveredMatched.length : (lead.lead_status === 'closed' ? Math.max(1, Number(lead.purchased_count) || 1) : 0);
                const totalBought = deliveredMatched.length > 0
                  ? deliveredMatched.reduce((s, d) => s + (Number(d.selling_price) || 0), 0)
                  : (lead.lead_status === 'closed' ? (Number(lead.total_purchased) || Number(lead.budget) || 0) : 0);
                const pendingBalance = matchedDeals
                  .filter((d) => d.deal_status !== 'delivered')
                  .reduce((s, d) => s + Math.max(0, (Number(d.selling_price) || 0) - (Number(d.down_payment) || 0)), Number(lead.outstanding_balance) || 0);
                                const isEditing = editingLeadId === lead.id;

                return (
                  <tr key={lead.id} className={isEditing ? 'bg-amber-50/70' : 'hover:bg-sky-50/40'}>
                    <td className="py-2 px-3 font-extrabold text-slate-900">{lead.customer_code}</td>
                    <td className="py-2 px-3 text-slate-600">{dateStr}</td>
                    <td className="py-2 px-3">
                      {isEditing ? (
                        <select
                          value={editLeadData.contact_channel}
                          onChange={(e) => setEditLeadData({ ...editLeadData, contact_channel: e.target.value })}
                          className="border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white font-bold"
                        >
                          <option value="Facebook">Facebook</option>
                          <option value="LINE">LINE</option>
                          <option value="TikTok">TikTok</option>
                          <option value="โทรศัพท์">โทรศัพท์</option>
                          <option value="Walk-in หน้าร้าน">Walk-in หน้าร้าน</option>
                              <option value="One2Car (วันทูคาร์)">One2Car (วันทูคาร์)</option>
    <option value="TaladROD (ตลาดรถ)">TaladROD (ตลาดรถ)</option>

                          <option value="อื่นๆ">อื่นๆ</option>
                        </select>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[11px]">
                          {lead.contact_channel || 'Facebook'}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      {isEditing ? (
                        <div className="space-y-1">
                          <input type="text" value={editLeadData.customer_name} onChange={(e) => setEditLeadData({ ...editLeadData, customer_name: e.target.value })} placeholder="ชื่อลูกค้า" className="w-36 border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white font-bold" />
                          <input type="text" value={editLeadData.customer_phone} onChange={(e) => setEditLeadData({ ...editLeadData, customer_phone: e.target.value })} placeholder="เบอร์โทร" className="w-36 border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white block" />
                        </div>
                      ) : (
                        <>
                          <p className="font-bold text-slate-900">{lead.customer_name}</p>
                          <p className="text-[11px] text-slate-500">{lead.customer_phone || '-'}</p>
                        </>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      {isEditing ? (
                        <div className="space-y-1">
                          <input type="text" value={editLeadData.interested_car} onChange={(e) => setEditLeadData({ ...editLeadData, interested_car: e.target.value })} placeholder="รุ่นที่สนใจ" className="w-36 border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white" />
                          <input type="number" value={editLeadData.budget} onChange={(e) => setEditLeadData({ ...editLeadData, budget: e.target.value })} placeholder="งบประมาณ" className="w-36 border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white block" />
                        </div>
                      ) : (
                        <>
                          <p className="font-semibold text-slate-800">{lead.interested_car || '-'}</p>
                          {Number(lead.budget) > 0 && <p className="text-[11px] text-slate-500">งบ {formatBaht(lead.budget)} บ.</p>}
                        </>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <select
                        value={lead.lead_status}
                        onChange={(e) => {
                          const nextSt = e.target.value as CrmLeadItem['lead_status'];
                          handleUpdateLeadField(lead.id, {
                            lead_status: nextSt,
                            purchased_count: nextSt === 'closed' ? Math.max(1, Number(lead.purchased_count) || 1) : 0,
                            total_purchased: nextSt === 'closed' ? (Number(lead.total_purchased) || Number(lead.budget) || 0) : 0,
                          });
                        }}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${stObj.badge}`}
                      >
                        {LEAD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 font-bold text-slate-700">
                      {isEditing ? (
                        <input type="text" value={editLeadData.sales_person} onChange={(e) => setEditLeadData({ ...editLeadData, sales_person: e.target.value })} placeholder="พนักงานดูแล" className="w-24 border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white" />
                      ) : (
                        lead.sales_person || '-'
                      )}
                    </td>
                                        {/* ช่องที่ 1: วันนัดติดตาม */}
                    <td className="py-2 px-3">
                      <input
                        type="date"
                        value={lead.next_followup_date || ''}
                        onChange={(e) => handleUpdateLeadField(lead.id, { next_followup_date: e.target.value || null })}
                        className="text-[11px] border border-slate-200 rounded-lg px-2 py-1 bg-white"
                      />
                    </td>

                    {/* ช่องที่ 2: หมายเหตุ และปุ่ม แก้ไข / ลบ */}
                    <td className="py-2 px-3 border-r border-slate-200">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-[140px]">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editLeadData.note}
                              onChange={(e) => setEditLeadData({ ...editLeadData, note: e.target.value })}
                              placeholder="หมายเหตุ"
                              className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white"
                            />
                          ) : (
                            <span className="text-[11px] text-slate-700 whitespace-normal">
                              {lead.note || '-'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await handleUpdateLeadField(lead.id, {
                                    contact_channel: editLeadData.contact_channel,
                                    customer_name: editLeadData.customer_name.trim() || lead.customer_name,
                                    customer_phone: editLeadData.customer_phone.trim(),
                                    interested_car: editLeadData.interested_car.trim(),
                                    budget: Number(editLeadData.budget) || 0,
                                    sales_person: editLeadData.sales_person.trim(),
                                    note: editLeadData.note.trim(),
                                  });
                                  setEditingLeadId(null);
                                }}
                                className="text-[11px] bg-emerald-600 text-white font-bold px-2 py-1 rounded-lg cursor-pointer"
                              >
                                บันทึก
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingLeadId(null)}
                                className="text-[11px] text-slate-500 font-bold px-1.5 cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingLeadId(lead.id);
                                  setEditLeadData({
                                    contact_channel: lead.contact_channel || 'Facebook',
                                    customer_name: lead.customer_name || '',
                                    customer_phone: lead.customer_phone || '',
                                    interested_car: lead.interested_car || '',
                                    budget: String(lead.budget || ''),
                                    sales_person: lead.sales_person || '',
                                    note: lead.note || '',
                                  });
                                }}
                                className="text-[11px] text-sky-700 hover:text-sky-900 font-bold px-1.5 cursor-pointer"
                              >
                                <button
  type="button"
  onClick={() => handleSendLeadToDeal(lead)}
  className="text-[11px] bg-purple-900 hover:bg-purple-800 text-white font-bold px-2 py-0.5 rounded-md cursor-pointer"
  title="ส่งข้อมูลลูกค้าไปเปิดเคสจอง/ไฟแนนซ์ในข้อ 2"
>
  ส่งเปิดเคส
</button>

                                แก้ไข
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLead(lead.id)}
                                className="text-[11px] text-rose-500 hover:text-rose-700 font-bold px-1 cursor-pointer"
                              >
                                ลบ
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-2 px-2.5 text-center font-extrabold text-slate-900 bg-amber-50/50">{boughtCount}</td>
                    <td className="py-2 px-3 text-right font-extrabold text-slate-900 bg-amber-50/50">{totalBought > 0 ? formatBaht(totalBought) : '-'}</td>
                    <td className="py-2 px-3 text-right font-extrabold text-rose-600 bg-amber-50/50">{pendingBalance > 0 ? formatBaht(pendingBalance) : '-'}</td>
                    <td className="py-2 px-3 text-center bg-amber-50/50">
                      <span className={`text-[11px] ${alertInfo.className}`}>{alertInfo.text}</span>
                    </td>
                  </tr>
                );

              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
})()}


        {activeTab === 'expenses' && (
          <section className="space-y-5">
            <form
              onSubmit={handleAddExpense}
              className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-950">
                  บันทึกรายการเบิกเงินสดย่อย & ค่าเก็บงานรถ
                </h2>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-extrabold cursor-pointer print:hidden"
                >
                  พิมพ์ / บันทึกเป็น PDF
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">รหัสรถ (ถ้ามี)</label>
                  <input
                    type="text"
                    value={expCarCode}
                    onChange={(e) => setExpCarCode(e.target.value)}
                    placeholder="เช่น MT-005"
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
                    placeholder="เช่น เก็บสีกันชนหน้า, ถ่ายน้ำมันเครื่อง"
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-700">วันที่:</span>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  + บันทึกรายการเบิกจ่าย
                </button>
              </div>
            </form>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 overflow-x-auto space-y-3">
              <div className="flex gap-1.5 print:hidden">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setExpFilter(st)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer ${
                      expFilter === st ? 'bg-purple-900 text-white' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    {st === 'all' ? 'ทั้งหมด' : st === 'pending' ? 'รออนุมัติ' : st === 'approved' ? 'อนุมัติแล้ว' : 'ไม่อนุมัติ'}
                  </button>
                ))}
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b">
                    <th className="p-3">วันที่</th>
                    <th className="p-3">รหัสรถ</th>
                    <th className="p-3">รายละเอียด</th>
                    <th className="p-3">ผู้เบิก</th>
                    <th className="p-3">จำนวนเงิน</th>
                    <th className="p-3">สถานะ</th>
                    <th className="p-3 print:hidden">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {expenses
                    .filter((ex) => (expFilter === 'all' ? true : ex.approval_status === expFilter))
                    .map((ex) => (
                      <tr key={ex.id}>
                        <td className="p-3">{ex.expense_date}</td>
                        <td className="p-3 font-extrabold text-purple-900">{ex.car_code || '-'}</td>
                        <td className="p-3">
                          <strong>{ex.category}:</strong> {ex.description}
                        </td>
                        <td className="p-3">{ex.requested_by}</td>
                        <td className="p-3 font-extrabold">{formatBaht(ex.amount)} บ.</td>
                        <td className="p-3 font-bold">
                          {ex.approval_status === 'approved' ? 'อนุมัติแล้ว' : ex.approval_status === 'pending' ? 'รออนุมัติ' : 'ไม่อนุมัติ'}
                        </td>
                        <td className="p-3 print:hidden">
                          <div className="flex gap-1.5">
                            {currentUser.role === 'owner' && ex.approval_status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => handleApproveExpense(ex.id, 'approved')}
                                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                              >
                                อนุมัติ
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(ex.id)}
                              className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 font-bold cursor-pointer"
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
          </section>
        )}

        {activeTab === 'vat' && (
          <section className="space-y-5">
            <form
              onSubmit={handleCreateVatDoc}
              className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-lg font-extrabold text-slate-950">
                ออกใบกำกับภาษี / ใบเสร็จรับเงิน (VAT 7%)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">รหัสรถ (พิมพ์เพื่อดึงราคา)</label>
                  <input
                    type="text"
                    value={vatCarCode}
                    onChange={(e) => handleSelectCarForVat(e.target.value)}
                    placeholder="เช่น MT-005"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="font-bold text-slate-700">รายละเอียดรถยนต์ / สินค้า *</label>
                  <input
                    type="text"
                    required
                    value={vatCarTitle}
                    onChange={(e) => setVatCarTitle(e.target.value)}
                    placeholder="เช่น รถยนต์ Toyota Yaris ปี 2022 ทะเบียน..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">รูปแบบการคิด VAT</label>
                  <select
                    value={vatMode}
                    onChange={(e) => setVatMode(e.target.value as 'included' | 'excluded')}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    <option value="included">ราคารวม VAT 7% แล้ว (ถอด VAT ใน)</option>
                    <option value="excluded">ราคายังไม่รวม VAT (บวก VAT 7% เพิ่ม)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ชื่อลูกค้า / บริษัทผู้ซื้อ *</label>
                  <input
                    type="text"
                    required
                    value={vatCustomerName}
                    onChange={(e) => setVatCustomerName(e.target.value)}
                    placeholder="ชื่อบุคคล หรือ ชื่อบริษัทจำกัด"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เลขผู้เสียภาษี 13 หลัก</label>
                  <input
                    type="text"
                    value={vatTaxId}
                    onChange={(e) => setVatTaxId(e.target.value)}
                    placeholder="01055xxxxxxxx"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เบอร์โทรลูกค้า</label>
                  <input
                    type="tel"
                    value={vatPhone}
                    onChange={(e) => setVatPhone(e.target.value)}
                    placeholder="08x-xxx-xxxx"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ยอดเงิน (บาท) *</label>
                  <input
                    type="number"
                    required
                    value={vatGrandTotal}
                    onChange={(e) => setVatGrandTotal(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-extrabold text-purple-950"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input
                  type="text"
                  value={vatAddress}
                  onChange={(e) => setVatAddress(e.target.value)}
                  placeholder="ที่อยู่ลูกค้า / บริษัท สำหรับออกใบกำกับภาษี"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                />
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={vatNote}
                    onChange={(e) => setVatNote(e.target.value)}
                    placeholder="หมายเหตุ (ถ้ามี)"
                    className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-extrabold cursor-pointer shrink-0"
                  >
                    ออกใบกำกับภาษี & พิมพ์ PDF
                  </button>
                </div>
              </div>
            </form>
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-base font-extrabold text-slate-950">ประวัติใบกำกับภาษีที่ออกแล้ว</h3>
              <div className="space-y-2">
                {documents
                  .filter((d) => d.doc_type === 'vat')
                  .map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 text-xs"
                    >
                      <div>
                        <p className="font-extrabold text-purple-950">
                          {doc.doc_number} • {doc.customer_name}
                        </p>
                        <p className="text-slate-600">
                          {doc.car_title} • ก่อน VAT {formatBaht(doc.subtotal_amount)} + VAT{' '}
                          {formatBaht(doc.vat_amount)} = <strong>{formatBaht(doc.grand_total)} บ.</strong>
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPrintDoc(doc)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          เปิดดู / พิมพ์ PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-bold cursor-pointer"
                        >
                          ลบ
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'quotation' && (
          <section className="space-y-5">
                        <form
              onSubmit={handleCreateQuotation}
              className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-950">
                  สร้างใบเสนอราคารถยนต์ (Quotation) — บริษัท พี.เอ็ม.เอส ออโต้ เซ็นเตอร์ จำกัด
                </h2>
                               <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setQtPurchaseType('finance')}
                    className={`px-3 py-1.5 rounded-xl font-extrabold cursor-pointer ${
                      qtPurchaseType === 'finance'
                        ? 'bg-purple-900 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    จัดไฟแนนซ์ (ผ่อนชำระ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQtPurchaseType('cash_no_vat')}
                    className={`px-3 py-1.5 rounded-xl font-extrabold cursor-pointer ${
                      qtPurchaseType === 'cash_no_vat'
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    ซื้อเงินสด (ไม่มี VAT)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQtPurchaseType('cash_vat')}
                    className={`px-3 py-1.5 rounded-xl font-extrabold cursor-pointer ${
                      qtPurchaseType === 'cash_vat'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    ซื้อเงินสด (มี VAT 7%)
                  </button>
                </div>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">รหัสรถ (พิมพ์เพื่อดึงราคา)</label>
                  <input
                    type="text"
                    value={qtCarCode}
                    onChange={(e) => handleSelectCarForQt(e.target.value)}
                    placeholder="เช่น MT-005"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="font-bold text-slate-700">รุ่นรถยนต์ที่เสนอราคา *</label>
                  <input
                    type="text"
                    required
                    value={qtCarTitle}
                    onChange={(e) => setQtCarTitle(e.target.value)}
                    placeholder="เช่น Honda City 1.0 Turbo SV ปี 2021"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ราคารถสุทธิ (บาท) *</label>
                  <input
                    type="number"
                    required
                    value={qtPrice}
                    onChange={(e) => setQtPrice(e.target.value)}
                    placeholder="ราคารถ (รวม VAT)"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-extrabold text-purple-950"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ชื่อลูกค้า / บริษัท (เว้นว่างได้)</label>
                  <input
                    type="text"
                    value={qtCustomerName}
                    onChange={(e) => setQtCustomerName(e.target.value)}
                    placeholder="ปล่อยว่างถ้ายังไม่ระบุชื่อ"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เบอร์โทรลูกค้า</label>
                  <input
                    type="tel"
                    value={qtPhone}
                    onChange={(e) => setQtPhone(e.target.value)}
                    placeholder="08x-xxx-xxxx"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เลขผู้เสียภาษีลูกค้า (ถ้ามี)</label>
                  <input
                    type="text"
                    value={qtCustomerTaxId}
                    onChange={(e) => setQtCustomerTaxId(e.target.value)}
                    placeholder="เลข 13 หลัก"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เงินมัดจำการจอง (บาท) *</label>
                  <input
                    type="number"
                    required
                    value={qtBookingDeposit}
                    onChange={(e) => setQtBookingDeposit(e.target.value)}
                    placeholder="10000"
                    className="w-full px-3 py-2.5 rounded-xl border border-amber-400 bg-amber-50/40 font-bold text-purple-950"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1 sm:col-span-2">
                  <label className="font-bold text-slate-700">ที่อยู่ลูกค้า (ถ้ามี)</label>
                  <input
                    type="text"
                    value={qtCustomerAddress}
                    onChange={(e) => setQtCustomerAddress(e.target.value)}
                    placeholder="ที่อยู่สำหรับออกเอกสาร"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>

                {qtPurchaseType === 'finance' ? (
                  <>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">ธนาคาร / เงินดาวน์ (บาท)</label>
                      <div className="flex gap-2">
                        <select
                          value={qtBank}
                          onChange={(e) => setQtBank(e.target.value)}
                          className="w-1/2 px-2 py-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          {FINANCE_BANKS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          value={qtDown}
                          onChange={(e) => setQtDown(e.target.value)}
                          placeholder="ดาวน์"
                          className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">จำนวนงวด / ค่างวดต่อเดือน</label>
                      <div className="flex gap-2">
                        <select
                          value={qtMonths}
                          onChange={(e) => setQtMonths(e.target.value)}
                          className="w-1/2 px-2 py-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          <option value="48">48 งวด</option>
                          <option value="60">60 งวด</option>
                          <option value="72">72 งวด</option>
                          <option value="84">84 งวด</option>
                        </select>
                        <input
                          type="number"
                          value={qtMonthly}
                          onChange={(e) => setQtMonthly(e.target.value)}
                          placeholder="บาท/เดือน"
                          className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-300 font-bold"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                                  <div className="sm:col-span-2 flex items-center bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2 text-emerald-900 font-bold">
                    {qtPurchaseType === 'cash_vat'
                      ? '✓ โหมดซื้อเงินสด (มี VAT 7%): ระบบจะถอดยอดก่อน VAT และแยกภาษีมูลค่าเพิ่ม 7% ให้อัตโนมัติ'
                      : '✓ โหมดซื้อเงินสด (ไม่มี VAT): แสดงราคาสุทธิเต็มจำนวนโดยไม่แยกภาษีมูลค่าเพิ่ม'}
                  </div>

                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 text-xs">
                <input
                  type="text"
                  value={qtNote}
                  onChange={(e) => setQtNote(e.target.value)}
                  placeholder="รายการของแถมและโปรโมชันเพิ่มเติม (เช่น ฟรีประกันชั้น 1, ฟรีค่าโอน)"
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-extrabold cursor-pointer shrink-0"
                >
                  สร้างใบเสนอราคา & พิมพ์ PDF
                </button>
              </div>
            </form>


            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-base font-extrabold text-slate-950">ประวัติใบเสนอราคาที่สร้างแล้ว</h3>
              <div className="space-y-2">
                {documents
                  .filter((d) => d.doc_type === 'quotation')
                  .map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 text-xs"
                    >
                      <div>
                        <p className="font-extrabold text-purple-950">
                          {doc.doc_number} • {doc.customer_name} ({doc.car_title})
                        </p>
                        <p className="text-slate-600">
                          ราคา {formatBaht(doc.grand_total)} บ. • ดาวน์ {formatBaht(doc.down_payment)} บ. •{' '}
                          {doc.finance_bank} ({doc.installment_months} งวด x {formatBaht(doc.monthly_installment)} บ.)
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPrintDoc(doc)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          เปิดดู / พิมพ์ PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-bold cursor-pointer"
                        >
                          ลบ
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        )}
      </main>
      {/* ==================== Modal จัดการรหัสผ่านพนักงาน ==================== */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border-2 border-purple-200 space-y-5 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-purple-950">จัดการรหัสผ่านพนักงาน</h3>
                <p className="text-xs text-slate-500">
                  {canManageUsers
                    ? 'เพิ่มพนักงานใหม่ หรือแก้ไขรหัสผ่านเข้าสำนักงาน (เฉพาะเจ้าของ/ผู้ดูแล)'
                    : 'ดูรายชื่อพนักงานในระบบ (เฉพาะเจ้าของและผู้ดูแลเท่านั้นที่แก้ไขได้)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUserModal(false);
                  setEditingStaffId(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* ฟอร์มเพิ่มพนักงานใหม่ (แสดงเฉพาะเจ้าของและผู้ดูแล) */}
            {canManageUsers && (
              <form onSubmit={handleAddOfficeUser} className="bg-purple-50/80 border border-purple-200 rounded-2xl p-4 space-y-3 text-xs">
                <p className="font-extrabold text-purple-950">+ เพิ่มผู้ใช้งาน / พนักงานใหม่</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="ชื่อพนักงาน (เช่น เซลล์เอ)"
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                  />
                  <input
                    type="text"
                    required
                    placeholder="ตั้งรหัสผ่านใหม่"
                    value={newStaffPass}
                    onChange={(e) => setNewStaffPass(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono font-bold"
                  />
                  <select
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value as UserRole)}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                  >
                    <option value="staff">ฝ่ายขาย / สำนักงาน</option>
                    <option value="owner">เจ้าของ / ผู้ดูแล (เห็นกำไร)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-extrabold cursor-pointer"
                >
                  บันทึกเพิ่มพนักงานใหม่
                </button>
              </form>
            )}

            {/* รายชื่อพนักงานทั้งหมดในระบบ */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              <p className="text-xs font-extrabold text-slate-700">
                รายชื่อพนักงานในระบบ ({officeUsers.length} คน)
              </p>
              {officeUsers.map((u) => {
                const isOwnerRole = u.role === 'admin' || u.role === 'owner';
                const isEditing = editingStaffId === u.id && canManageUsers;
                const isFallbackCode = String(u.id).startsWith('fallback_');

                return (
                  <div
                    key={u.id}
                    className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    {isEditing ? (
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={editStaffName}
                          onChange={(e) => setEditStaffName(e.target.value)}
                          placeholder="ชื่อพนักงาน"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold"
                        />
                        <input
                          type="text"
                          value={editStaffPass}
                          onChange={(e) => setEditStaffPass(e.target.value)}
                          placeholder="รหัสผ่านใหม่"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
                        />
                        <select
                          value={editStaffRole}
                          onChange={(e) => setEditStaffRole(e.target.value as UserRole)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold"
                        >
                          <option value="staff">ฝ่ายขาย / สำนักงาน</option>
                          <option value="owner">เจ้าของ / ผู้ดูแล (เห็นกำไร)</option>
                        </select>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900 text-sm">{u.name}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isOwnerRole
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-purple-100 text-purple-800'
                            }`}
                          >
                            {isOwnerRole ? 'เจ้าของ / ผู้ดูแล' : 'ฝ่ายขาย'}
                          </span>
                        </div>
                        <p className="text-slate-500">
                          รหัสผ่าน:{' '}
                          <span className="font-mono font-extrabold text-purple-950">
                            {canManageUsers ? u.passcode : '••••••••'}
                          </span>
                        </p>
                      </div>
                    )}

                    {/* ปุ่มแก้ไขและลบ (เฉพาะเจ้าของและผู้ดูแล และต้องเป็นรายการที่อยู่ในฐานข้อมูล) */}
                    {canManageUsers && !isFallbackCode && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveEditOfficeUser(u.id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                            >
                              บันทึก
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStaffId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStaffId(u.id);
                                setEditStaffName(u.name);
                                setEditStaffPass(u.passcode);
                                setEditStaffRole(isOwnerRole ? 'owner' : 'staff');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 font-bold cursor-pointer"
                            >
                              แก้รหัส / ชื่อ
                            </button>
                            {officeUsers.filter((x) => !String(x.id).startsWith('fallback_')).length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteOfficeUser(u.id, u.name)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold cursor-pointer"
                              >
                                ลบ
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

            {editingDealId && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto print:hidden">
          <form
            onSubmit={handleSaveEditedDeal}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border-2 border-purple-200 space-y-4 my-8 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-purple-950">แก้ไขข้อมูลเคสลูกค้า</h3>
                <p className="text-slate-500">อัปเดตรายละเอียดรถ ตัวเลขไฟแนนซ์ ค่าคอมฯ หรือข้อมูลลูกค้า</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDealId(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                ปิด
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">รหัสรถ</label>
                <input
                  type="text"
                  value={editDealData.car_code}
                  onChange={(e) => setEditDealData({ ...editDealData, car_code: e.target.value })}
                  placeholder="เช่น MT-005"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">รุ่นรถยนต์ *</label>
                <input
                  type="text"
                  required
                  value={editDealData.car_title}
                  onChange={(e) => setEditDealData({ ...editDealData, car_title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">ชื่อลูกค้า *</label>
                <input
                  type="text"
                  required
                  value={editDealData.customer_name}
                  onChange={(e) => setEditDealData({ ...editDealData, customer_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">เบอร์โทรลูกค้า</label>
                <input
                  type="tel"
                  value={editDealData.customer_phone}
                  onChange={(e) => setEditDealData({ ...editDealData, customer_phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">เซลส์ผู้ดูแล</label>
                <input
                  type="text"
                  value={editDealData.sales_person}
                  onChange={(e) => setEditDealData({ ...editDealData, sales_person: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">ช่องทางการติดต่อ</label>
                <select
                  value={editDealData.contact_channel}
                  onChange={(e) => setEditDealData({ ...editDealData, contact_channel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="Facebook">Facebook (เพจ)</option>
                  <option value="LINE">LINE</option>
                  <option value="TikTok">TikTok</option>
                  <option value="โทรศัพท์">โทรศัพท์</option>
                  <option value="Walk-in หน้าร้าน">Walk-in หน้าร้าน</option>
                  <option value="One2Car (วันทูคาร์)">One2Car (วันทูคาร์)</option>
                  <option value="TaladROD (ตลาดรถ)">TaladROD (ตลาดรถ)</option>
                  <option value="อื่นๆ">อื่นๆ</option>
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">ธนาคาร / ไฟแนนซ์ที่ยื่น</label>
                <select
                  value={editDealData.finance_bank}
                  onChange={(e) => setEditDealData({ ...editDealData, finance_bank: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                >
                  {FINANCE_BANKS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">ราคาขาย (บาท)</label>
                <input
                  type="number"
                  value={editDealData.selling_price}
                  onChange={(e) => setEditDealData({ ...editDealData, selling_price: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">เงินดาวน์ (บาท)</label>
                <input
                  type="number"
                  value={editDealData.down_payment}
                  onChange={(e) => setEditDealData({ ...editDealData, down_payment: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">เงินจอง (บาท)</label>
                <input
                  type="number"
                  value={editDealData.booking_fee}
                  onChange={(e) => setEditDealData({ ...editDealData, booking_fee: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">ยอดจัดไฟแนนซ์ (บาท)</label>
                <input
                  type="number"
                  value={editDealData.finance_amount}
                  onChange={(e) => setEditDealData({ ...editDealData, finance_amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ซับดาวน์ / หัก (บาท)</label>
                <input
                  type="number"
                  value={editDealData.sub_down}
                  onChange={(e) => setEditDealData({ ...editDealData, sub_down: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ค่าคอมฯ ไฟแนนซ์รับ (บาท)</label>
                <input
                  type="number"
                  value={editDealData.finance_com}
                  onChange={(e) => setEditDealData({ ...editDealData, finance_com: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-emerald-700"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">วันที่ส่งมอบรถจริง</label>
                <input
                  type="date"
                  value={editDealData.delivery_date}
                  onChange={(e) => setEditDealData({ ...editDealData, delivery_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
                            <div className="space-y-1">
                <label className="font-bold text-slate-700">เลขไมล์วันปล่อยรถ (กม.)</label>
                <input
                  type="number"
                  value={editDealData.delivery_mileage}
                  onChange={(e) => setEditDealData({ ...editDealData, delivery_mileage: e.target.value })}
                  placeholder="เช่น 45200"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-purple-950"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">หมายเหตุ</label>
                <input
                  type="text"
                  value={editDealData.note}
                  onChange={(e) => setEditDealData({ ...editDealData, note: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingDealId(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl bg-purple-900 hover:bg-purple-800 text-white font-extrabold cursor-pointer"
              >
                บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {viewingDocsCar && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-purple-200 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900">
                  เอกสารภายในรถ (เฉพาะพนักงาน)
                </span>
                <h3 className="text-base font-extrabold text-slate-950 mt-1">
                  {viewingDocsCar.car_code ? `[${viewingDocsCar.car_code}] ` : ''}
                  {viewingDocsCar.title || `${viewingDocsCar.brand} ${viewingDocsCar.model}`}
                </h3>
                <p className="text-xs text-slate-500">ทะเบียน: {viewingDocsCar.plate || '-'}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingDocsCar(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                ปิด
              </button>
            </div>

            {!Array.isArray(viewingDocsCar.internal_docs) || viewingDocsCar.internal_docs.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                ยังไม่มีเอกสารแนบสำหรับรถคันนี้ (อัปโหลดได้ที่หน้า Admin)
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {viewingDocsCar.internal_docs.map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                  >
                    <span className="font-bold text-slate-800 truncate">📄 {doc.name}</span>
                    <div className="flex gap-1.5 shrink-0">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-purple-900 hover:bg-purple-800 text-white font-bold"
                      >
                        เปิดดู
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(doc.url);
                          alert('คัดลอกลิงก์เอกสารแล้ว สามารถวางส่งในแชทลูกค้าได้ทันที!');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                      >
                        คัดลอกลิงก์ส่งลูกค้า
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
