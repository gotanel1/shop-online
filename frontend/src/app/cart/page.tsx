"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  MapPin,
  CreditCard,
  CheckCircle,
  Upload,
  Loader2,
  ArrowRight,
  AlertTriangle,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { api, CartItem, CustomerAddress } from "@/lib/api-client";
import Header from "@/components/Header";

export default function CartPage() {
  const router = useRouter();

  // ข้อมูลตะกร้าและสถานะการโหลด
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartRefresh, setCartRefresh] = useState(0);

  // ขั้นตอนของ Multi-step Checkout: 1 = ตะกร้า, 2 = ที่อยู่จัดส่ง, 3 = ชำระเงิน/สลิป
  const [step, setStep] = useState<number>(1);
  const [orderDocno, setOrderDocno] = useState<string>("");
  const [orderTotal, setOrderTotal] = useState<number>(0);

  // ข้อมูลที่อยู่จัดส่ง
  const [address, setAddress] = useState<CustomerAddress>({
    phone: "",
    fname: "",
    lname: "",
    FullName: "",
    detail: "",
    subdistrict: "",
    district: "",
    province: "",
    zip_code: "",
    num_h: "",
    lat: "",
    lng: "",
  });

  // สถานะอัปโหลดสลิป
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreview, setSlipPreview] = useState<string | null>(null);
  const [uploadingSlip, setUploadingSlip] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // โหลดรายการสินค้าในตะกร้า
  const fetchCartItems = useCallback(() => {
    let active = true;
    Promise.resolve().then(async () => {
      if (!active) return;
      setLoading(true);
      try {
        const items = await api.cart.getItems();
        if (active) {
          setCartItems(items);
        }
      } catch (err) {
        console.error("Failed to fetch cart items:", err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const cleanup = fetchCartItems();
    return () => {
      if (cleanup) cleanup();
    };
  }, [fetchCartItems, cartRefresh]);

  // ตรวจสอบสถานะการเข้าสู่ระบบ
  useEffect(() => {
    const phone = sessionStorage.getItem("phone_customer");
    if (!phone) {
      router.push("/login");
    }
  }, [router]);

  // โหลดที่อยู่เริ่มต้นเมื่อเข้าสู่ขั้นตอนที่ 2
  useEffect(() => {
    if (step === 2) {
      const loadDefaultAddress = async () => {
        try {
          const defaultAddr = await api.cart.getDefaultAddress();
          setAddress((prev) => ({
            ...prev,
            ...defaultAddr,
            phone:
              defaultAddr.phone ||
              sessionStorage.getItem("phone_customer") ||
              "",
            fname:
              defaultAddr.fname ||
              sessionStorage.getItem("fname_customer") ||
              "",
            lname:
              defaultAddr.lname ||
              sessionStorage.getItem("lname_customer") ||
              "",
          }));
        } catch (err) {
          console.error("Failed to load default address:", err);
        }
      };
      loadDefaultAddress();
    }
  }, [step]);

  // แก้ไขจำนวนสินค้า
  const handleUpdateAmount = async (
    rowno: number,
    currentAmount: number,
    delta: number,
    maxStock: number,
  ) => {
    const newAmount = currentAmount + delta;
    if (newAmount < 1) return;
    if (newAmount > maxStock) return;

    try {
      const res = await api.cart.edit(rowno, newAmount);
      if (res.st) {
        setCartRefresh((prev) => prev + 1);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ลบสินค้าออกจากตะกร้า
  const handleRemoveItem = async (rowno: number) => {
    try {
      const res = await api.cart.remove(rowno);
      if (res.st) {
        setCartRefresh((prev) => prev + 1);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // คำนวณราคาสินค้าในตะกร้า
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.amount,
    0,
  );
  const deliveryFee = subtotal >= 300 || subtotal === 0 ? 0 : 40; // ส่งฟรีเมื่อซื้อครบ 300 บาท
  const grandTotal = subtotal + deliveryFee;

  // ตรวจสอบสินค้าล้นคลัง (มีชิ้นไหน ERR === 1 หรือไม่)
  const hasStockError = cartItems.some((item) => item.ERR === 1);

  // ดำเนินการสั่งซื้อ (บันทึกออเดอร์)
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !address.fname ||
      !address.lname ||
      !address.phone ||
      !address.num_h ||
      !address.detail ||
      !address.subdistrict ||
      !address.district ||
      !address.province ||
      !address.zip_code
    ) {
      alert("กรุณากรอกข้อมูลที่อยู่จัดส่งให้ครบถ้วนทุกช่อง");
      return;
    }

    setLoading(true);
    try {
      const res = await api.orders.place({
        num_h: address.num_h,
        address: address.detail || "",
        tambon: address.subdistrict || "",
        ampher: address.district || "",
        province: address.province || "",
        postcode: address.zip_code || "",
        lat: address.lat || "",
        long: address.lng || "",
      });

      if (res.st && res.docno) {
        setOrderDocno(res.docno);
        setOrderTotal(grandTotal);
        setStep(3); // ไปขั้นตอนชำระเงิน
        setCartRefresh((prev) => prev + 1); // รีเฟรชยอดตะกร้า
      } else {
        alert("เกิดข้อผิดพลาดในการบันทึกคำสั่งซื้อ กรุณาลองใหม่อีกครั้ง");
      }
    } catch (err) {
      console.error(err);
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setLoading(false);
    }
  };

  // จัดการเลือกไฟล์สลิป
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSlipFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSlipPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // ดำเนินการอัปโหลดไฟล์สลิป
  const handleUploadSlip = async () => {
    if (!slipFile || !orderDocno) return;
    setUploadingSlip(true);

    try {
      const res = await api.orders.uploadPay(orderDocno, slipFile);
      if (res) {
        setUploadSuccess(true);
      }
    } catch (err) {
      console.error(err);
      alert("เกิดข้อผิดพลาดในการอัปโหลดหลักฐานการชำระเงิน");
    } finally {
      setUploadingSlip(false);
    }
  };

  return (
    <>
      <Header cartRefreshTrigger={cartRefresh} />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Progress Stepper */}
        <div className="mb-12 max-w-xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full font-bold border transition-all ${
                  step >= 1
                    ? "bg-emerald-500 border-emerald-500 text-white shadow-md"
                    : "bg-white border-slate-200 text-slate-400"
                }`}
              >
                1
              </div>
              <span
                className={`mt-2 text-xs font-bold ${step >= 1 ? "text-slate-800" : "text-slate-400"}`}
              >
                ตะกร้าสินค้า
              </span>
            </div>
            <div
              className={`flex-1 h-0.5 mx-4 transition-colors ${step >= 2 ? "bg-emerald-500" : "bg-slate-200"}`}
            />
            <div className="flex flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full font-bold border transition-all ${
                  step >= 2
                    ? "bg-emerald-500 border-emerald-500 text-white shadow-md"
                    : "bg-white border-slate-200 text-slate-400"
                }`}
              >
                2
              </div>
              <span
                className={`mt-2 text-xs font-bold ${step >= 2 ? "text-slate-800" : "text-slate-400"}`}
              >
                ที่อยู่จัดส่ง
              </span>
            </div>
            <div
              className={`flex-1 h-0.5 mx-4 transition-colors ${step >= 3 ? "bg-emerald-500" : "bg-slate-200"}`}
            />
            <div className="flex flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full font-bold border transition-all ${
                  step >= 3
                    ? "bg-emerald-500 border-emerald-500 text-white shadow-md"
                    : "bg-white border-slate-200 text-slate-400"
                }`}
              >
                3
              </div>
              <span
                className={`mt-2 text-xs font-bold ${step >= 3 ? "text-slate-800" : "text-slate-400"}`}
              >
                ชำระเงิน
              </span>
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1: ตะกร้าสินค้า */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
            >
              {loading ? (
                <div className="flex h-64 items-center justify-center">
                  <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
                </div>
              ) : cartItems.length > 0 ? (
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                  {/* รายการสินค้าทางฝั่งซ้าย */}
                  <div className="lg:col-span-2 space-y-4">
                    <h2 className="text-xl font-bold text-slate-800 mb-2">
                      รายการสินค้าในตะกร้า
                    </h2>

                    {hasStockError && (
                      <div className="flex items-center gap-3 rounded-2xl bg-rose-50 border border-rose-100 p-4 text-rose-800 text-sm">
                        <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0" />
                        <span className="font-semibold">
                          มีสินค้าบางรายการระบุจำนวนเกินสต็อกคงเหลือที่มีอยู่จริงในคลัง
                          กรุณาปรับลดจำนวนสินค้าก่อนทำรายการชำระเงิน
                        </span>
                      </div>
                    )}

                    {cartItems.map((item) => (
                      <div
                        key={item.rowno}
                        className={`flex flex-col sm:flex-row items-center gap-5 sm:gap-6 rounded-3xl border p-5 sm:p-6 bg-white shadow-xs transition-all ${
                          item.ERR === 1
                            ? "border-rose-200 bg-rose-50/20"
                            : "border-slate-200/60"
                        }`}
                      >
                        {/* ภาพสินค้า */}
                        <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                          {item.img_primary ? (
                            <Image
                              src={item.img_primary}
                              alt={item.name}
                              fill
                              className="object-cover"
                              sizes="80px"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-300">
                              ไม่มีรูป
                            </div>
                          )}
                        </div>

                        {/* ข้อมูลชื่อและคำอธิบาย */}
                        <div className="flex-1 text-center sm:text-left space-y-2">
                          <h4 className="font-bold text-slate-800 text-sm">
                            {item.name}
                          </h4>
                          <p className="text-xs text-slate-400 line-clamp-1">
                            {item.description}
                          </p>
                          <p className="text-sm font-bold text-rose-500">
                            ฿{item.price.toLocaleString("th-TH")}
                          </p>
                        </div>

                        {/* แผงควบคุมและแจ้งเตือนจำนวน */}
                        <div className="flex flex-col items-center sm:items-end gap-2 shrink-0">
                          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 p-1.5 bg-slate-50/50">
                            <button
                              type="button"
                              disabled={item.amount <= 1}
                              onClick={() =>
                                handleUpdateAmount(
                                  item.rowno,
                                  item.amount,
                                  -1,
                                  item.qua,
                                )
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 shadow-xs active:scale-95 disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="text-sm font-bold text-slate-700 w-5 text-center">
                              {item.amount}
                            </span>
                            <button
                              type="button"
                              disabled={item.amount >= item.qua}
                              onClick={() =>
                                handleUpdateAmount(
                                  item.rowno,
                                  item.amount,
                                  1,
                                  item.qua,
                                )
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 shadow-xs active:scale-95 disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>

                          {item.ERR === 1 ? (
                            <span className="text-[10px] font-bold text-rose-500 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100/50 animate-pulse">
                              * สินค้าเหลือ {item.qua} ชิ้น
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-slate-400">
                              มีในคลังทั้งหมด {item.qua} รายการ
                            </span>
                          )}
                        </div>

                        {/* ปุ่มลบ */}
                        <button
                          onClick={() => handleRemoveItem(item.rowno)}
                          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 border border-transparent hover:border-rose-100 transition-all cursor-pointer shrink-0"
                          title="ลบออกจากตะกร้า"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* สรุปออเดอร์ทางขวา */}
                  <div className="lg:col-span-1">
                    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm space-y-6">
                      <h3 className="font-bold text-base text-slate-800 pb-3 border-b border-slate-100">
                        สรุปการสั่งซื้อ
                      </h3>

                      <div className="space-y-3 text-sm">
                        <div className="flex justify-between text-slate-500 font-medium">
                          <span>รวมค่าสินค้า</span>
                          <span>฿{subtotal.toLocaleString("th-TH")}</span>
                        </div>
                        <div className="flex justify-between text-slate-500 font-medium">
                          <span>ค่าจัดส่ง</span>
                          <span>
                            {deliveryFee === 0
                              ? "จัดส่งฟรี"
                              : `฿${deliveryFee}`}
                          </span>
                        </div>
                        {deliveryFee > 0 && (
                          <p className="text-[11px] text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-100/30">
                            * ช้อปเพิ่มอีก ฿
                            {(300 - subtotal).toLocaleString("th-TH")}{" "}
                            เพื่อรับสิทธิ์ส่งฟรี!
                          </p>
                        )}
                        <div className="pt-4 border-t border-slate-100 flex justify-between text-base font-bold text-slate-800">
                          <span>ยอดชำระเงินสุทธิ</span>
                          <span className="text-lg text-rose-500">
                            ฿{grandTotal.toLocaleString("th-TH")}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => setStep(2)}
                        disabled={hasStockError}
                        className="w-full flex justify-center items-center gap-2 rounded-2xl bg-emerald-500 py-3.5 font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-600 active:scale-98 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                      >
                        <span>ระบุที่อยู่จัดส่ง</span>
                        <ArrowRight className="h-4.5 w-4.5" />
                      </button>

                      <Link
                        href="/"
                        className="w-full flex justify-center items-center gap-2 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>ช้อปต่อหมวดหมู่อื่น</span>
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center py-16 px-6 sm:py-24 sm:px-10 text-slate-400 rounded-3xl border border-dashed border-slate-200 bg-white text-center shadow-xs">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-slate-50 border border-slate-200/80 text-slate-400 mb-6 shadow-xs">
                    <ShoppingBag className="h-9 w-9" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800">
                    ไม่มีสินค้าในตะกร้าของคุณ
                  </h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">
                    ช้อปสินค้าโอท็อปท้องถิ่นและยาสมุนไพรพื้นบ้านเลยตอนนี้
                  </p>
                  <Link
                    href="/"
                    className="mt-8 inline-flex items-center justify-center rounded-2xl bg-emerald-500 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition-all cursor-pointer active:scale-98"
                  >
                    กลับไปเลือกดูสินค้า
                  </Link>
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 2: ที่อยู่จัดส่ง */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="max-w-2xl mx-auto"
            >
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-sm">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-6 text-slate-800">
                  <MapPin className="h-5.5 w-5.5 text-emerald-500" />
                  <h2 className="text-xl font-bold">
                    กรอกที่อยู่สำหรับรับสินค้า
                  </h2>
                </div>

                <form onSubmit={handlePlaceOrder} className="space-y-4">
                  {/* แถวชื่อ นามสกุล */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        ชื่อจริง
                      </label>
                      <input
                        type="text"
                        required
                        value={address.fname}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            fname: e.target.value,
                          }))
                        }
                        placeholder="กรอกชื่อจริงของคุณ"
                        className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        นามสกุล
                      </label>
                      <input
                        type="text"
                        required
                        value={address.lname}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            lname: e.target.value,
                          }))
                        }
                        placeholder="กรอกนามสกุลจริงของคุณ"
                        className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>

                  {/* แถวเบอร์ติดต่อ */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-600">
                      เบอร์โทรศัพท์ติดต่อ
                    </label>
                    <input
                      type="tel"
                      required
                      pattern="[0-9]{10}"
                      value={address.phone}
                      onChange={(e) =>
                        setAddress((prev) => ({
                          ...prev,
                          phone: e.target.value.replace(/\D/g, ""),
                        }))
                      }
                      placeholder="กรอกเบอร์โทรศัพท์ 10 หลัก"
                      className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </div>

                  {/* บ้านเลขที่ / รายละเอียดสถานที่ */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-1 space-y-1.5 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        บ้านเลขที่/ห้องเลขที่
                      </label>
                      <input
                        type="text"
                        required
                        value={address.num_h || ""}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            num_h: e.target.value,
                          }))
                        }
                        placeholder="เช่น 123/45"
                        className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        รายละเอียดสถานที่ (ถนน/ซอย/หมู่บ้าน)
                      </label>
                      <input
                        type="text"
                        required
                        value={address.detail || ""}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            detail: e.target.value,
                          }))
                        }
                        placeholder="เช่น หมู่บ้านสุขใจ ซอย 5 ถนนมิตรภาพ"
                        className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>

                  {/* ตำบล อำเภอ */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        ตำบล / แขวง
                      </label>
                      <input
                        type="text"
                        required
                        value={address.subdistrict || ""}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            subdistrict: e.target.value,
                          }))
                        }
                        placeholder="กรอกชื่อตำบล"
                        className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        อำเภอ / เขต
                      </label>
                      <input
                        type="text"
                        required
                        value={address.district || ""}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            district: e.target.value,
                          }))
                        }
                        placeholder="กรอกชื่ออำเภอ"
                        className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>

                  {/* จังหวัด รหัสไปรษณีย์ */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        จังหวัด
                      </label>
                      <input
                        type="text"
                        required
                        value={address.province || ""}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            province: e.target.value,
                          }))
                        }
                        placeholder="กรอกชื่อจังหวัด"
                        className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        รหัสไปรษณีย์
                      </label>
                      <input
                        type="text"
                        required
                        pattern="[0-9]{5}"
                        value={address.zip_code || ""}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            zip_code: e.target.value.replace(/\D/g, ""),
                          }))
                        }
                        placeholder="รหัสไปรษณีย์ 5 หลัก"
                        className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm text-slate-800 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>

                  {/* สรุปราคารวมสั้นๆ */}
                  <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 flex justify-between items-center text-sm mb-4">
                    <span className="font-bold text-slate-600">
                      ยอดเงินที่ต้องชำระสุทธิ:
                    </span>
                    <span className="text-lg font-bold text-rose-500">
                      ฿{grandTotal.toLocaleString("th-TH")}
                    </span>
                  </div>

                  {/* ปุ่มส่งคำขอและปุ่มย้อนกลับ */}
                  <div className="flex gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex-1 flex justify-center items-center gap-2 rounded-2xl border border-slate-200 bg-white py-3.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>ย้อนกลับไปตะกร้า</span>
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 flex justify-center items-center gap-2 rounded-2xl bg-emerald-500 py-3.5 font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-600 cursor-pointer active:scale-98 disabled:opacity-50"
                    >
                      {loading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <>
                          <span>สั่งซื้อสินค้า</span>
                          <CheckCircle className="h-4.5 w-4.5" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {/* STEP 3: หน้าจอแสดงช่องชำระเงิน QR code และอัปโหลดสลิป */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              className="max-w-md mx-auto text-center"
            >
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-sm space-y-8">
                {/* สั่งซื้อสำเร็จ */}
                <div className="space-y-2">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 border border-emerald-200">
                    <CheckCircle className="h-7 w-7 animate-bounce-short" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    สั่งซื้อสินค้าสำเร็จ!
                  </h2>
                  <p className="text-xs text-slate-400 font-bold tracking-wider">
                    เลขที่คำสั่งซื้อ: {orderDocno}
                  </p>
                </div>

                {uploadSuccess ? (
                  /* หน้าจอแสดงความยินดีเมื่อโอนสลิปเรียบร้อย */
                  <div className="space-y-8 pt-6 border-t border-slate-100">
                    <div className="rounded-2xl bg-emerald-50/50 border border-emerald-100/50 p-6 text-center space-y-3">
                      <p className="text-sm font-bold text-emerald-800">
                        อัปโหลดหลักฐานการโอนเรียบร้อย!
                      </p>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        เจ้าหน้าที่ฝ่ายการชำระเงินจะตรวจสอบความถูกต้องของสลิปการโอนเงินของท่านภายในระยะเวลาทำการ
                        และท่านสามารถติดตามความคืบหน้าของสถานะพัสดุได้ที่หน้าจัดส่งพัสดุ
                      </p>
                    </div>

                    <div className="space-y-3">
                      <Link
                        href="/purchase"
                        className="w-full flex justify-center items-center gap-2 rounded-2xl bg-emerald-500 py-3.5 font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-600 active:scale-98 cursor-pointer"
                      >
                        <span>ติดตามการซื้อของฉัน</span>
                        <ArrowRight className="h-4.5 w-4.5" />
                      </Link>
                      <Link
                        href="/"
                        className="w-full flex justify-center items-center gap-2 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                      >
                        <span>กลับสู่หน้าแรกร้านค้า</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* หน้าจอแสดง QR Code โอนเงิน */
                  <div className="space-y-8 pt-6 border-t border-slate-100">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-400 font-bold uppercase">
                        ยอดชำระเงินที่ถูกต้อง
                      </p>
                      <p className="text-3xl font-extrabold text-rose-500">
                        ฿{orderTotal.toLocaleString("th-TH")}
                      </p>
                      <p className="text-[10px] text-slate-500 font-bold flex items-center justify-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                        <span>โอนเงินผ่านระบบพร้อมเพย์ (PromptPay QR)</span>
                      </p>
                    </div>

                    {/* QR Code */}
                    <div className="relative mx-auto w-52 h-52 overflow-hidden rounded-2xl border border-slate-200 p-2.5 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={api.orders.getPromptPayQrUrl(orderDocno)}
                        alt="PromptPay QR Code"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <p className="text-[10px] text-slate-400 font-medium leading-relaxed px-4">
                      *
                      สามารถสแกนเพื่อโอนเงินเข้าบัญชีร้านค้าวิสาหกิจชุมชนได้ทันที
                      ยอดเงินจะตรงกับข้อมูลคำสั่งสั่งซื้อโดยอัตโนมัติ
                    </p>

                    {/* กล่องอัปโหลดไฟล์หลักฐาน */}
                    <div className="space-y-3 pt-2 text-left">
                      <label className="text-xs font-bold text-slate-600">
                        แนบหลักฐานการโอนเงิน (สลิปการโอน)
                      </label>

                      {!slipPreview ? (
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-emerald-400 bg-slate-50/50 hover:bg-emerald-50/10 cursor-pointer rounded-2xl py-8 px-4 transition-all">
                          <Upload className="h-8 w-8 text-slate-300 mb-2" />
                          <span className="text-xs font-semibold text-slate-500">
                            กดเพื่ออัปโหลดไฟล์สลิป
                          </span>
                          <span className="text-[10px] text-slate-400 mt-1">
                            ไฟล์ประเภท JPG, JPEG, PNG
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                          />
                        </label>
                      ) : (
                        <div className="space-y-3">
                          <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={slipPreview}
                              alt="Slip Preview"
                              className="w-full h-full object-contain"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setSlipFile(null);
                                setSlipPreview(null);
                              }}
                              className="absolute top-2 right-2 rounded-xl bg-slate-900/60 p-2 text-white hover:bg-slate-900/80 transition-all cursor-pointer"
                              title="ลบรูปภาพ"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={handleUploadSlip}
                            disabled={uploadingSlip}
                            className="w-full flex justify-center items-center gap-2 rounded-2xl bg-slate-950 py-3.5 font-semibold text-white transition-all hover:bg-slate-800 cursor-pointer active:scale-98 disabled:opacity-50"
                          >
                            {uploadingSlip ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              <>
                                <Upload className="h-4.5 w-4.5" />
                                <span>อัปโหลดสลิปเงินโอน</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {!slipPreview && (
                      <div className="pt-2">
                        <Link
                          href="/purchase"
                          className="w-full flex justify-center items-center gap-2 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                        >
                          <span>โอนทีหลัง / ไปประวัติการซื้อ</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </>
  );
}
