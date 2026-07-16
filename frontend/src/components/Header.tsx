'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { ShoppingCart, LogOut, User, Menu, X } from 'lucide-react';
import Image from 'next/image';
import Logo from '../../public/logo.png';
import { api } from '@/lib/api-client';

interface HeaderProps {
  cartRefreshTrigger?: number; // ตัวกระตุ้นให้อัปเดตจำนวนตะกร้า
}

export default function Header({ cartRefreshTrigger = 0 }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  
  const [customer, setCustomer] = useState<{ fname: string; lname: string } | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // โหลดข้อมูลลูกค้าจาก Session (จำลอง Client-side Auth State)
  useEffect(() => {
    const phone = sessionStorage.getItem('phone_customer');
    const fname = sessionStorage.getItem('fname_customer');
    const lname = sessionStorage.getItem('lname_customer');
    
    Promise.resolve().then(() => {
      if (phone && fname && lname) {
        setCustomer({ fname, lname });
      } else {
        setCustomer(null);
      }
    });
  }, [pathname]);

  // ดึงจำนวนของในตะกร้า
  const fetchCartCount = useCallback(async () => {
    try {
      const res = await api.cart.getCount();
      setCartCount(res.num);
    } catch (err) {
      console.error('Failed to fetch cart count:', err);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchCartCount();
    });
  }, [cartRefreshTrigger, pathname, fetchCartCount]);

  // ออกจากระบบ
  const handleLogout = () => {
    sessionStorage.clear();
    setCustomer(null);
    setCartCount(0);
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          
          {/* ส่วนโลโก้ */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3 cursor-pointer group">
              <div className="relative flex h-10 w-10 overflow-hidden rounded-xl bg-emerald-500 shadow-md shadow-emerald-500/20 transition-transform group-hover:scale-105">
                <Image src={Logo} alt="Logo" fill sizes="40px" className="object-cover" />
              </div>
              <span className="hidden sm:block text-lg font-bold text-slate-800 tracking-tight leading-none">
                วิสาหกิจชุมชนออนไลน์
              </span>
            </Link>
            
            {/* เมนูหลักสำหรับ Desktop */}
            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/"
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  pathname === '/'
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                แคตตาล็อก
              </Link>
              <Link
                href="/purchase"
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  pathname === '/purchase'
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                การซื้อของฉัน
              </Link>
            </nav>
          </div>

          {/* ส่วนสมาชิิกและตะกร้า */}
          <div className="flex items-center gap-3">
            
            {/* ตะกร้าสินค้า */}
            <Link
              href="/cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-800 transition-all shadow-sm cursor-pointer"
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white animate-bounce-short">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* ข้อมูลลูกค้า/ปุ่ม Login */}
            {customer ? (
              <div className="hidden md:flex items-center gap-3 pl-2 border-l border-slate-200">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold border border-emerald-200">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="text-left leading-tight">
                    <p className="text-xs text-slate-400 font-medium">ยินดีต้อนรับ</p>
                    <p className="text-sm font-semibold text-slate-700">
                      {customer.fname} {customer.lname}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all border border-transparent cursor-pointer"
                  title="ออกจากระบบ"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden md:flex items-center justify-center rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-500/10 hover:bg-emerald-600 transition-all cursor-pointer active:scale-98"
              >
                เข้าสู่ระบบ
              </Link>
            )}

            {/* ปุ่มเปิดเมนูสำหรับอุปกรณ์พกพา */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex md:hidden h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-800 transition-all cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

          </div>
        </div>
      </div>

      {/* เมนูสำหรับอุปกรณ์พกพา (Mobile Drawer Menu) */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200/80 bg-white/95 px-4 py-3 space-y-2 backdrop-blur-md">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-4 py-3 rounded-xl text-base font-semibold transition-all ${
              pathname === '/' ? 'bg-emerald-50 text-emerald-600' : 'text-slate-600'
            }`}
          >
            แคตตาล็อก
          </Link>
          <Link
            href="/purchase"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-4 py-3 rounded-xl text-base font-semibold transition-all ${
              pathname === '/purchase' ? 'bg-emerald-50 text-emerald-600' : 'text-slate-600'
            }`}
          >
            การซื้อของฉัน
          </Link>
          
          {customer ? (
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold">
                  <User className="h-5 w-5" />
                </div>
                <div className="text-left leading-tight">
                  <p className="text-[10px] text-slate-400 font-medium">ผู้ใช้งาน</p>
                  <p className="text-sm font-semibold text-slate-700">
                    {customer.fname} {customer.lname}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 border border-rose-100/50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-center rounded-xl bg-emerald-500 py-3 text-base font-semibold text-white shadow-md shadow-emerald-500/10 cursor-pointer"
            >
              เข้าสู่ระบบ
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
