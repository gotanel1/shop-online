'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Plus, Minus, ShoppingCart, SlidersHorizontal, ArrowUpDown, X, Loader2, Info, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, Product, ProductType } from '@/lib/api-client';
import Header from '@/components/Header';

export default function Home() {
  const router = useRouter();

  // State การดึงข้อมูลและคัดกรอง
  const [products, setProducts] = useState<Product[]>([]);
  const [types, setTypes] = useState<ProductType[]>([]);
  
  const [selectedType, setSelectedType] = useState<string>('');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500]);
  const [sortOption, setSortOption] = useState<string>('0');
  
  const [loading, setLoading] = useState(false);
  const [cartRefresh, setCartRefresh] = useState(0);

  // States ค้นหา
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  
  // Responsive States
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // States สำหรับกล่องสไลด์ตะกร้าสินค้า (Cart Slide-over Drawer)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // ระบบหน่วงการดึงข้อมูลค้นหา (Debounce/Rebound)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // โหลดประเภทสินค้าและสินค้าทั้งหมดตอนเริ่มต้น
  useEffect(() => {
    const initData = async () => {
      setLoading(true);
      try {
        const [typesData, productsData] = await Promise.all([
          api.products.getTypes(),
          api.products.list()
        ]);
        setTypes(typesData);
        setProducts(productsData);
      } catch (err) {
        console.error('Failed to fetch initial data:', err);
      } finally {
        setLoading(false);
      }
    };
    initData();
  }, []);

  // ดึงข้อมูลสินค้าเมื่อตัวกรองเปลี่ยน
  const fetchFilteredProducts = useCallback(() => {
    let active = true;

    Promise.resolve().then(async () => {
      if (!active) return;
      setLoading(true);
      try {
        const filtered = await api.products.list({
          type: selectedType,
          priceStart: priceRange[0],
          priceEnd: priceRange[1],
          sort: sortOption,
          search: debouncedSearchTerm
        });
        if (active) {
          setProducts(filtered);
        }
      } catch (err) {
        console.error('Failed to filter products:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
    };
  }, [selectedType, priceRange, sortOption, debouncedSearchTerm]);

  // ดึงสินค้าคัดกรองเมื่อเปลี่ยนหมวดหมู่, ตัวกรองราคา, การเรียง หรือคำค้นหา
  useEffect(() => {
    const cleanup = fetchFilteredProducts();
    return () => {
      if (cleanup) cleanup();
    };
  }, [fetchFilteredProducts]);

  // เปิด Drawer เพิ่มสินค้าลงตะกร้า
  const handleOpenDrawer = (product: Product) => {
    const isLoggedIn = sessionStorage.getItem('phone_customer');
    
    // บังคับล็อกอินก่อนทำรายการตาม Logic เดิม
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }

    if (product.qua <= 0) return; // สินค้าหมด

    setSelectedProduct(product);
    setQuantity(1);
    setIsDrawerOpen(true);
  };

  // ดำเนินการเพิ่มลงตะกร้า
  const handleAddToCart = async () => {
    if (!selectedProduct) return;
    setAddingToCart(true);

    try {
      const res = await api.cart.add(selectedProduct.docno, quantity);
      if (res.st) {
        // อัปเดตสถิติตะกร้าบน Header
        setCartRefresh(prev => prev + 1);
        setIsDrawerOpen(false);
        
        // แสดง Toast แจ้งเตือนแบบพรีเมียม
        setToastMessage(`เพิ่ม ${selectedProduct.name} จำนวน ${quantity} ชิ้น เรียบร้อย!`);
        setTimeout(() => setToastMessage(null), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <>
      <Header cartRefreshTrigger={cartRefresh} />
      
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        
        {/* ส่วนหัวแสดงหัวข้อหน้าหลัก */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-800">แคตตาล็อกสินค้า</h1>
            <p className="mt-1.5 text-sm text-slate-500">เลือกชมสินค้าคุณภาพพรีเมียมจากชุมชนวิสาหกิจเพื่อคุณ</p>
          </div>
          
          {/* แถบค้นหา และเรียงลำดับสินค้า */}
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            {/* ช่องค้นหาดีไซน์พรีเมียม */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="ค้นหาสินค้าจากชื่อ/รายละเอียด..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-800 placeholder-slate-400 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* ส่วนการเรียงลำดับสินค้า (Sorting) - ซ่อนบนมือถือแสดงบนจอใหญ่ */}
            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-2 text-slate-500">
                <ArrowUpDown className="h-4 w-4" />
                <span className="text-xs font-semibold">เรียงลำดับ:</span>
              </div>
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 cursor-pointer"
              >
                <option value="0">ยอดนิยม</option>
                <option value="1">ราคามาก - น้อย</option>
                <option value="2">ราคาน้อย - มาก</option>
                <option value="3">วันที่ลงขาย</option>
              </select>
            </div>
          </div>
        </div>

        {/* จัดโครงสร้างแบบ 2 คอลัมน์สำหรับ Desktop (Responsive Sidebar) */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
          
          {/* ส่วน Sidebar สำหรับตัวกรอง (Desktop Sidebar) - ซ่อนบนจอมือถือ */}
          <aside className="hidden lg:block space-y-6 lg:col-span-1">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 mb-5 text-slate-800">
                <SlidersHorizontal className="h-5 w-5 text-emerald-500" />
                <h3 className="font-bold text-base">ตัวกรองค้นหา</h3>
              </div>

              {/* คัดกรองตามหมวดหมู่ประเภทสินค้า */}
              <div className="space-y-3 mb-6">
                <h4 className="text-sm font-bold text-slate-700">หมวดหมู่สินค้า</h4>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-3 rounded-xl px-3 py-2 cursor-pointer hover:bg-slate-50 transition-all">
                    <input
                      type="radio"
                      name="category"
                      checked={selectedType === ''}
                      onChange={() => setSelectedType('')}
                      className="h-4.5 w-4.5 border-slate-300 text-emerald-500 focus:ring-emerald-500/20 cursor-pointer"
                    />
                    <span className="text-sm font-semibold text-slate-600">ทั้งหมด</span>
                  </label>
                  {types.map((type) => (
                    <label key={type.docno} className="flex items-center gap-3 rounded-xl px-3 py-2 cursor-pointer hover:bg-slate-50 transition-all">
                      <input
                        type="radio"
                        name="category"
                        checked={selectedType === type.docno}
                        onChange={() => setSelectedType(type.docno)}
                        className="h-4.5 w-4.5 border-slate-300 text-emerald-500 focus:ring-emerald-500/20 cursor-pointer"
                      />
                      <span className="text-sm font-semibold text-slate-600">{type.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* คัดกรองตามราคาสินค้า */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-700">ช่วงราคา</span>
                  <span className="font-bold text-emerald-600">฿{priceRange[0]} - ฿{priceRange[1]}</span>
                </div>
                
                <input
                  type="range"
                  min="0"
                  max="500"
                  step="10"
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none"
                />
                
                <button
                  onClick={fetchFilteredProducts}
                  className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white transition-all hover:bg-slate-800 cursor-pointer active:scale-98"
                >
                  ค้นหาตามตัวกรอง
                </button>
              </div>
            </div>
          </aside>

          {/* ส่วนแสดงตารางรายการสินค้า (Product Grid) */}
          <div className="lg:col-span-3">
            {/* โชว์ปุ่มตัวกรองและหมวดหมู่แนวนอนเฉพาะบนจอมือถือ (Mobile Responsive Filter controls) */}
            <div className="flex lg:hidden overflow-x-auto pb-3 mb-4 gap-2 scrollbar-none -mx-4 px-4">
              <button
                onClick={() => setSelectedType('')}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all border cursor-pointer ${
                  selectedType === ''
                    ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                ทั้งหมด
              </button>
              {types.map((type) => (
                <button
                  key={type.docno}
                  onClick={() => setSelectedType(type.docno)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all border cursor-pointer ${
                    selectedType === type.docno
                      ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {type.name}
                </button>
              ))}
            </div>

            <div className="flex lg:hidden items-center justify-between gap-3 mb-6">
              {/* เรียงลำดับ (Sort) บนมือถือ */}
              <div className="flex-1 flex items-center gap-2 border border-slate-200 bg-white rounded-2xl px-3.5 py-2.5 shadow-xs">
                <ArrowUpDown className="h-4 w-4 text-slate-400" />
                <select
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                  className="w-full text-xs font-bold text-slate-700 bg-transparent border-none outline-none cursor-pointer"
                >
                  <option value="0">ยอดนิยม</option>
                  <option value="1">ราคามาก-น้อย</option>
                  <option value="2">ราคาน้อย-มาก</option>
                  <option value="3">วันที่ลงขาย</option>
                </select>
              </div>

              {/* กรองราคา (Price Filter Toggle) บนมือถือ */}
              <button
                onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
                className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition-all shadow-xs cursor-pointer ${
                  isMobileFilterOpen
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>กรองราคา</span>
              </button>
            </div>

            {/* แผงช่วงราคาพับได้บนมือถือ */}
            <AnimatePresence>
              {isMobileFilterOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden lg:hidden mb-6"
                >
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 space-y-4 shadow-sm">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-700">ช่วงราคา</span>
                      <span className="font-bold text-emerald-600">฿{priceRange[0]} - ฿{priceRange[1]}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="500"
                      step="10"
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                      className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none"
                    />
                    <button
                      onClick={() => {
                        fetchFilteredProducts();
                        setIsMobileFilterOpen(false);
                      }}
                      className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white transition-all hover:bg-slate-800 cursor-pointer active:scale-98"
                    >
                      ตกลง
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {loading ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
              </div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {products.map((product, index) => (
                  <motion.div
                    key={product.docno}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => handleOpenDrawer(product)}
                    className={`group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/60 bg-white shadow-sm hover:shadow-xl transition-all duration-300 ${
                      product.qua > 0 ? 'cursor-pointer hover:-translate-y-1' : 'opacity-75 cursor-not-allowed'
                    }`}
                  >
                    
                    {/* ภาพหลักสินค้า */}
                    <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                      {product.img_primary ? (
                        <Image
                          src={product.img_primary}
                          alt={product.name}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          sizes="(max-w-7xl) 25vw, (max-w-md) 50vw, 100vw"
                          priority={index < 4}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-300">
                          ไม่มีรูปภาพ
                        </div>
                      )}
                      
                      {/* แถบสินค้าหมด Ribbon */}
                      {product.qua === 0 && (
                        <div className="absolute top-3 right-3 rounded-lg bg-rose-500 px-2.5 py-1 text-[10px] font-bold text-white shadow-md">
                          สินค้าหมด
                        </div>
                      )}
                    </div>

                    {/* รายละเอียดการ์ดสินค้า */}
                    <div className="flex flex-1 flex-col p-4">
                      <span className="text-[10px] font-bold text-emerald-600 tracking-wider uppercase mb-1">
                        {product.name_type}
                      </span>
                      <h4 className="text-sm font-bold text-slate-800 group-hover:text-emerald-500 line-clamp-1 transition-all">
                        {product.name}
                      </h4>
                      <p className="mt-1 text-xs text-slate-400 line-clamp-2 font-medium flex-1">
                        {product.description}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-base font-bold text-rose-500">
                          ฿{product.price.toLocaleString('th-TH')}
                        </span>
                        
                        {product.qua > 0 && (
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-50 group-hover:bg-emerald-500 text-slate-400 group-hover:text-white transition-all shadow-sm">
                            <Plus className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-slate-400 rounded-3xl border border-dashed border-slate-200 bg-white">
                <Info className="h-10 w-10 mb-2.5 text-slate-300" />
                <p className="text-sm font-semibold">ไม่พบสินค้าในหมวดหมู่นี้หรืออยู่ในราคาดังกล่าว</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* บานเลื่อนเพิ่มลงตะกร้าสินค้า (Slide-over Cart Drawer) */}
      <AnimatePresence>
        {isDrawerOpen && selectedProduct && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            {/* พื้นหลังทึบโปร่งแสงเบลอ */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            />
            
            {/* บานเลื่อนจริง */}
            <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="w-screen max-w-md bg-white shadow-2xl flex flex-col"
              >
                
                {/* ส่วนหัวของ Drawer */}
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                  <h3 className="text-lg font-bold text-slate-800">เพิ่มสินค้าลงตะกร้า</h3>
                  <button
                    onClick={() => setIsDrawerOpen(false)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* เนื้อหารายละเอียดสินค้าใน Drawer */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  
                  {/* รูปสินค้า */}
                  <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-50 border border-slate-100">
                    {selectedProduct.img_primary ? (
                      <Image
                        src={selectedProduct.img_primary}
                        alt={selectedProduct.name}
                        fill
                        className="object-cover"
                        sizes="(max-w-md) 100vw, 400px"
                        priority
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-300">
                        ไม่มีรูปภาพ
                      </div>
                    )}
                  </div>

                  {/* คำอธิบาย */}
                  <div className="space-y-2">
                    <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-600 border border-emerald-100/50">
                      {selectedProduct.name_type}
                    </span>
                    <h2 className="text-2xl font-bold text-slate-800">{selectedProduct.name}</h2>
                    <p className="text-sm text-slate-500 font-medium leading-relaxed">{selectedProduct.description}</p>
                  </div>

                  {/* ราคาและสต็อกสินค้า */}
                  <div className="flex justify-between items-center rounded-2xl bg-slate-50 p-4.5 border border-slate-100">
                    <div className="text-left">
                      <p className="text-xs text-slate-400 font-medium">ราคาต่อหน่วย</p>
                      <p className="text-2xl font-bold text-rose-500">฿{selectedProduct.price.toLocaleString('th-TH')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400 font-medium">คลังคงเหลือ</p>
                      <p className="text-sm font-semibold text-slate-700">มีอยู่ {selectedProduct.qua} รายการ</p>
                    </div>
                  </div>

                  {/* แผงปรับเลือกจำนวน */}
                  <div className="space-y-3 pt-2">
                    <span className="block text-sm font-bold text-slate-700">ระบุจำนวนสินค้า</span>
                    <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-2 bg-slate-50/50">
                      <button
                        type="button"
                        disabled={quantity <= 1}
                        onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 shadow-sm active:scale-95 transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <span className="text-lg font-bold text-slate-800">{quantity}</span>
                      <button
                        type="button"
                        disabled={quantity >= selectedProduct.qua}
                        onClick={() => setQuantity(prev => Math.min(selectedProduct.qua, prev + 1))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 shadow-sm active:scale-95 transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                    <span className="block text-[11px] text-slate-400 font-medium">
                      * สามารถเพิ่มได้สูงสุดเท่ากับจำนวนสต็อกสินค้าในคลัง
                    </span>
                  </div>
                </div>

                {/* ส่วนท้ายของ Drawer ปุ่มกดตกลง */}
                <div className="p-6 border-t border-slate-100">
                  <button
                    onClick={handleAddToCart}
                    disabled={addingToCart || selectedProduct.qua <= 0}
                    className="w-full flex justify-center items-center gap-2 rounded-2xl bg-emerald-500 py-4 font-semibold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-600 active:scale-98 disabled:opacity-50 cursor-pointer"
                  >
                    {addingToCart ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        <ShoppingCart className="h-5 w-5" />
                        <span>เพิ่มลงตะกร้าสินค้า (฿{(selectedProduct.price * quantity).toLocaleString('th-TH')})</span>
                      </>
                    )}
                  </button>
                </div>

              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* กล่องแสดง Toast แจ้งเตือนแบบลอยตัว (Premium Floating Notification) */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3.5 rounded-2xl border border-emerald-100 bg-white px-6 py-4.5 shadow-xl shadow-emerald-500/10 text-emerald-800"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-wide">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
