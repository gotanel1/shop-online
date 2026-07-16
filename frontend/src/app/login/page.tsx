"use client";

import React, { useState } from "react";
import Image from "next/image";
import Logo from "../../../public/logo.png";
import { useRouter } from "next/navigation";
import {
  Phone,
  User,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api-client";

export default function LoginPage() {
  const router = useRouter();

  // State ต่างๆ ของฟอร์ม
  const [formState, setFormState] = useState<"login" | "register">("login");
  const [phone, setPhone] = useState("");
  const [fname, setFname] = useState("");
  const [lname, setLname] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // ฟังก์ชันจัดฟอร์แมตเบอร์โทรศัพท์ระหว่างกรอก (เฉพาะตัวเลข 10 หลัก)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, "");
    if (value.length <= 10) {
      setPhone(value);
      setError(null);
    }
  };

  // ดำเนินการเข้าสู่ระบบ
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length !== 10) {
      setError("กรุณากรอกเบอร์โทรศัพท์ให้ครบ 10 หลัก");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.auth.login(phone);

      if (res.code === 1) {
        // เข้าสู่ระบบสำเร็จ
        setSuccess("เข้าสู่ระบบสำเร็จ! กำลังนำคุณเข้าสู่หน้าหลัก...");
        // จำลองเก็บข้อมูลลง Session ฝั่ง Client
        sessionStorage.setItem("phone_customer", phone);
        sessionStorage.setItem("fname_customer", "สมชาย"); // ใน API จริงค่านี้จะมาจาก Backend
        sessionStorage.setItem("lname_customer", "ดีใจ");

        setTimeout(() => {
          router.push("/");
        }, 1500);
      } else if (res.code === 2) {
        // ไม่พบข้อมูลผู้ใช้ในระบบ -> สลับไปฟอร์มลงทะเบียน
        setFormState("register");
      } else if (res.code === 3) {
        setError(res.msg || "บัญชีของคุณถูกระงับการเข้าใช้งาน");
      }
    } catch (err: any) {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ดำเนินการลงทะเบียน
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fname.trim() || !lname.trim()) {
      setError("กรุณากรอกชื่อและนามสกุลจริงของคุณ");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.auth.register(phone, fname, lname);
      if (res.code === 1) {
        setSuccess("สมัครสมาชิกสำเร็จ! ยินดีต้อนรับเข้าสู่ระบบ...");
        sessionStorage.setItem("phone_customer", phone);
        sessionStorage.setItem("fname_customer", fname);
        sessionStorage.setItem("lname_customer", lname);

        setTimeout(() => {
          router.push("/");
        }, 1500);
      } else {
        setError("เกิดข้อผิดพลาดในการลงทะเบียน กรุณาลองใหม่อีกครั้ง");
      }
    } catch (err: any) {
      setError("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้งภายหลัง");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-radial from-slate-100 to-slate-200 px-4 py-12 sm:px-6 lg:px-8">
      {/* การ์ดแก้วโปร่งแสง (Premium Glassmorphic Card) */}
      <div className="w-full max-w-md space-y-8 rounded-3xl border border-white/50 bg-white/80 p-8 shadow-2xl backdrop-blur-xl sm:p-10">
        {/* หัวข้อหน้าจอ */}
        <div className="text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl  text-white">
            <Image src={Logo} alt="Community Logo" width={100} height={100} />
          </div>
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-slate-800">
            วิสาหกิจชุมชนออนไลน์
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            ร้านค้าสำหรับสินค้าจากชุมชนเพื่อทุกความสุขของคุณ
          </p>
        </div>

        {/* ระบบแจ้งเตือนผลลัพธ์แบบสวยงาม (Alert Messages) */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-3 rounded-2xl bg-rose-50 border border-rose-200/50 p-4 text-sm text-rose-600 shadow-sm"
            >
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-3 rounded-2xl bg-emerald-50 border border-emerald-200/50 p-4 text-sm text-emerald-700 shadow-sm"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ส่วนฟอร์ม Login / Register (จำลองการเปลี่ยนฟิลด์ด้วย framer-motion) */}
        <div className="relative overflow-hidden">
          <AnimatePresence mode="wait">
            {formState === "login" ? (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleLoginSubmit}
                className="space-y-6"
              >
                <div>
                  <label
                    htmlFor="phone"
                    className="block text-sm font-medium text-slate-700"
                  >
                    เบอร์โทรศัพท์มือถือ
                  </label>
                  <div className="relative mt-2 rounded-2xl shadow-sm">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Phone className="h-5 w-5" />
                    </div>
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={handlePhoneChange}
                      required
                      placeholder="กรอกเบอร์โทรศัพท์ 10 หลัก (เช่น 086xxxxxxx)"
                      className="block w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-4.5 pl-12 pr-4 text-slate-800 placeholder-slate-400 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 text-lg"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || phone.length !== 10}
                  className="group relative flex w-full justify-center rounded-2xl bg-emerald-500 py-4.5 text-lg font-semibold text-white shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-600 active:scale-98 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <span>เข้าสู่ระบบ / ตรวจสอบสิทธิ์</span>
                      <ArrowRight className="absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </motion.form>
            ) : (
              <motion.form
                key="register-form"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleRegisterSubmit}
                className="space-y-5"
              >
                <div className="rounded-2xl bg-amber-50/80 border border-amber-200/50 p-4 text-xs text-amber-800">
                  ⚠️ ยังไม่มีบัญชีผู้ใช้งานนี้ในระบบ
                  กรุณากรอกชื่อและนามสกุลจริงเพื่อเข้าใช้งานครั้งแรก
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-600">
                    เบอร์โทรศัพท์มือถือ (ของท่าน)
                  </label>
                  <div className="relative mt-2 rounded-2xl shadow-sm opacity-70">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Phone className="h-5 w-5" />
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      readOnly
                      className="block w-full rounded-2xl border border-slate-200 bg-slate-100 py-4 pl-12 pr-4 text-slate-600 text-lg outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="fname"
                      className="block text-sm font-medium text-slate-700"
                    >
                      ชื่อจริง
                    </label>
                    <div className="relative mt-2 rounded-2xl shadow-sm">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                        <User className="h-5 w-5" />
                      </div>
                      <input
                        id="fname"
                        type="text"
                        value={fname}
                        onChange={(e) => setFname(e.target.value)}
                        required
                        placeholder="ชื่อ"
                        className="block w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-4 pl-12 pr-4 text-slate-800 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="lname"
                      className="block text-sm font-medium text-slate-700"
                    >
                      นามสกุล
                    </label>
                    <div className="relative mt-2 rounded-2xl shadow-sm">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                        <User className="h-5 w-5" />
                      </div>
                      <input
                        id="lname"
                        type="text"
                        value={lname}
                        onChange={(e) => setLname(e.target.value)}
                        required
                        placeholder="นามสกุล"
                        className="block w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-4 pl-12 pr-4 text-slate-800 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormState("login");
                      setError(null);
                    }}
                    className="flex-1 rounded-2xl border border-slate-200 py-4 font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-98 cursor-pointer"
                  >
                    ย้อนกลับ
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-2 rounded-2xl bg-emerald-500 py-4 font-semibold text-white shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-600 active:scale-98 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                    ) : (
                      "ลงทะเบียนเข้าใช้งาน"
                    )}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
