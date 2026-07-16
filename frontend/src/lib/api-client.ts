import axios from 'axios';

// 1. Config API_URL จาก environment variables
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const httpClient = axios.create({
  baseURL: API_URL,
  withCredentials: true, // รองรับ Session Cookie ของ PHP
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interfaces สำหรับการพิมพ์ข้อมูลอย่างเป็นระบบ (Strong Typing)
export interface ProductType {
  docno: string;
  name: string;
}

export interface Product {
  rowno: number;
  docno: string;
  docno_type: string;
  name: string;
  description: string;
  price: number;
  qua: number; // จำนวนคงเหลือในคลัง
  img_primary: string | null;
  name_type: string;
}

export interface CartItem {
  rowno: number;
  docno: string;
  name: string;
  description: string;
  price: number;
  img_primary: string | null;
  amount: number;
  qua: number;
  ERR: number; // 1 = เกินสต็อก, 0 = ปกติ
}

export interface OrderItem {
  doc_order: string;
  docno_product: string;
  name_product: string;
  price: number;
  amount: number;
  img_primary: string | null;
}

export interface Order {
  docno: string;
  phone_customer: string;
  price: number;
  remark: string;
  docno_address: string;
  st: number; // สถานะออเดอร์ 0-6
  create_at: string;
  list?: OrderItem[];
}

export interface CustomerAddress {
  phone: string;
  fname: string;
  lname: string;
  FullName: string;
  detail: string | null;
  subdistrict: string | null;
  district: string | null;
  province: string | null;
  zip_code: string | null;
  num_h: string | null;
  lat: string | null;
  lng: string | null;
}

// 2. ข้อมูล Mock Data สำหรับใช้ในช่วงพัฒนาระบบชั่วคราว
const MOCK_TYPES: ProductType[] = [
  { docno: 'TYPE001', name: 'สินค้าโอท็อป (OTOP)' },
  { docno: 'TYPE002', name: 'สมุนไพรพื้นบ้าน' },
  { docno: 'TYPE003', name: 'อาหารแปรรูป' },
  { docno: 'TYPE004', name: 'เครื่องจักสาน' },
];

const MOCK_PRODUCTS: Product[] = [
  {
    rowno: 1,
    docno: 'PROD001',
    docno_type: 'TYPE001',
    name: 'ชาสมุนไพรเก็กฮวยป่า',
    description: 'ชาเก็กฮวยป่าธรรมชาติ 100% กลิ่นหอมละมุน ช่วยผ่อนคลายความเครียด',
    price: 120.0,
    qua: 25,
    img_primary: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop',
    name_type: 'สินค้าโอท็อป (OTOP)',
  },
  {
    rowno: 2,
    docno: 'PROD002',
    docno_type: 'TYPE002',
    name: 'ยาหม่องสมุนไพรไพลดำ',
    description: 'สูตรเย็น บรรเทาอาการปวดเมื่อยตามร่างกาย เคล็ดขัดยอก',
    price: 89.0,
    qua: 10,
    img_primary: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=500&auto=format&fit=crop',
    name_type: 'สมุนไพรพื้นบ้าน',
  },
  {
    rowno: 3,
    docno: 'PROD003',
    docno_type: 'TYPE003',
    name: 'กล้วยตากพลังงานแสงอาทิตย์',
    description: 'กล้วยน้ำว้าตากธรรมชาติ หวานพอดี ไม่ใส่น้ำตาลเพิ่ม สะอาดถูกหลักอนามัย',
    price: 55.0,
    qua: 50,
    img_primary: 'https://images.unsplash.com/photo-1566393028639-d108a42c46a7?w=500&auto=format&fit=crop',
    name_type: 'อาหารแปรรูป',
  },
  {
    rowno: 4,
    docno: 'PROD004',
    docno_type: 'TYPE004',
    name: 'ตะกร้าสานหวายแท้',
    description: 'ตะกร้าหวายสำหรับจ่ายตลาด แข็งแรงทนทาน งานแฮนด์เมดประณีต',
    price: 350.0,
    qua: 5,
    img_primary: 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=500&auto=format&fit=crop',
    name_type: 'เครื่องจักสาน',
  },
];

let MOCK_CART: CartItem[] = [];
const MOCK_ORDERS: Order[] = [];

// 3. API Methods รองรับการเรียกแบบ REST-like Path
export const api = {
  // === Authentication ===
  auth: {
    // /api/auth/login
    login: async (phone: string): Promise<{ code: number; msg?: string }> => {
      console.log(`[API MOCK] POST /api/auth/login with phone: ${phone}`);
      
      // การเรียกใช้งาน API จริง (Comment ไว้เพื่อรอเปิดใช้งานทีหลัง)
      /*
      const response = await httpClient.post('/api/auth/index.php', {
        action: 'login',
        phone,
      });
      return response.data; // { code: 1 = เข้าสู่ระบบสำเร็จ, 2 = ให้สมัครสมาชิก, 3 = ระงับการใช้งาน }
      */

      // จำลองสถานการณ์: เบอร์ 0000000000 คือยังไม่ได้สมัครสมาชิก
      if (phone === '0000000000') {
        return { code: 2 }; // ไปหน้าสมัครสมาชิก
      } else if (phone === '9999999999') {
        return { code: 3, msg: 'บัญชีนี้ถูกระงับการใช้งาน' };
      }
      return { code: 1 }; // เข้าสู่ระบบสำเร็จ
    },

    // /api/auth/register
    register: async (phone: string, fname: string, lname: string): Promise<{ code: number }> => {
      console.log(`[API MOCK] POST /api/auth/register for: ${fname} ${lname} (${phone})`);
      
      /*
      const response = await httpClient.post('/api/auth/index.php', {
        action: 'regis',
        phone,
        fname,
        lname,
      });
      return response.data;
      */

      return { code: 1 };
    },
  },

  // === Products ===
  products: {
    // /api/products/types
    getTypes: async (): Promise<ProductType[]> => {
      console.log('[API MOCK] GET /api/products/types');

      /*
      const response = await httpClient.get('/api/product/type.php', {
        params: { action: 'views' }
      });
      return response.data;
      */

      return MOCK_TYPES;
    },

    // /api/products
    list: async (filters?: { type?: string; priceStart?: number; priceEnd?: number; sort?: string; search?: string }): Promise<Product[]> => {
      console.log('[API MOCK] GET /api/products with filters:', filters);

      /*
      const response = await httpClient.get('/api/product/index.php', {
        params: {
          action: filters ? 'view' : 'views',
          type: filters?.type || '',
          price_start: filters?.priceStart || 0,
          price_end: filters?.priceEnd || 500,
          sort: filters?.sort || '0',
          search: filters?.search || ''
        }
      });
      return response.data;
      */

      let products = [...MOCK_PRODUCTS];

      if (filters) {
        if (filters.type) {
          products = products.filter(p => p.docno_type === filters.type);
        }
        if (filters.priceStart !== undefined && filters.priceEnd !== undefined) {
          products = products.filter(p => p.price >= filters.priceStart! && p.price <= filters.priceEnd!);
        }
        if (filters.search) {
          const query = filters.search.toLowerCase();
          products = products.filter(p => 
            p.name.toLowerCase().includes(query) || 
            p.description.toLowerCase().includes(query)
          );
        }
        if (filters.sort) {
          if (filters.sort === '1') {
            products.sort((a, b) => b.price - a.price); // ราคามาก-น้อย
          } else if (filters.sort === '2') {
            products.sort((a, b) => a.price - b.price); // ราคาน้อย-มาก
          }
        }
      }

      return products;
    },
  },

  // === Cart ===
  cart: {
    // /api/cart
    getItems: async (): Promise<CartItem[]> => {
      console.log('[API MOCK] GET /api/cart');

      /*
      const response = await httpClient.get('/api/cart/index.php', {
        params: { action: 'views' }
      });
      return response.data;
      */

      return MOCK_CART;
    },

    // /api/cart/count
    getCount: async (): Promise<{ num: number }> => {
      console.log('[API MOCK] GET /api/cart/count');

      /*
      const response = await httpClient.get('/api/cart/index.php', {
        params: { action: 'view' }
      });
      return response.data; // { num: X }
      */

      const count = MOCK_CART.reduce((sum, item) => sum + item.amount, 0);
      return { num: count };
    },

    // /api/cart/add
    add: async (productDocno: string, amount: number): Promise<{ st: boolean }> => {
      console.log(`[API MOCK] POST /api/cart/add docno: ${productDocno}, amount: ${amount}`);

      /*
      const response = await httpClient.post('/api/cart/index.php', {
        action: 'add_cart',
        docno: productDocno,
        amount
      });
      return response.data;
      */

      const product = MOCK_PRODUCTS.find(p => p.docno === productDocno);
      if (product) {
        const existing = MOCK_CART.find(item => item.docno === productDocno);
        if (existing) {
          existing.amount += amount;
          if (existing.amount > product.qua) {
            existing.ERR = 1;
          }
        } else {
          MOCK_CART.push({
            rowno: MOCK_CART.length + 1,
            docno: product.docno,
            name: product.name,
            description: product.description,
            price: product.price,
            img_primary: product.img_primary,
            amount: amount,
            qua: product.qua,
            ERR: amount > product.qua ? 1 : 0,
          });
        }
      }
      return { st: true };
    },

    // /api/cart/edit
    edit: async (rowno: number, amount: number): Promise<{ st: boolean }> => {
      console.log(`[API MOCK] POST /api/cart/edit rowno: ${rowno}, amount: ${amount}`);

      /*
      const response = await httpClient.post('/api/cart/index.php', {
        action: 'edit',
        id: rowno,
        amount
      });
      return response.data;
      */

      const item = MOCK_CART.find(c => c.rowno === rowno);
      if (item) {
        item.amount = amount;
        item.ERR = amount > item.qua ? 1 : 0;
      }
      return { st: true };
    },

    // /api/cart/remove
    remove: async (rowno: number): Promise<{ st: boolean }> => {
      console.log(`[API MOCK] POST /api/cart/remove rowno: ${rowno}`);

      /*
      const response = await httpClient.post('/api/cart/index.php', {
        action: 'remove',
        id: rowno
      });
      return response.data;
      */

      MOCK_CART = MOCK_CART.filter(c => c.rowno !== rowno);
      return { st: true };
    },

    // /api/cart/default-address
    getDefaultAddress: async (): Promise<CustomerAddress> => {
      console.log('[API MOCK] GET /api/cart/default-address');

      /*
      const response = await httpClient.get('/api/cart/index.php', {
        params: { action: 'default_customer' }
      });
      return response.data;
      */

      return {
        phone: '0812345678',
        fname: 'สมชาย',
        lname: 'รักดี',
        FullName: 'สมชาย รักดี',
        detail: '123/45 หมู่บ้านสุขใจ ซอย 5 ถนนมิตรภาพ',
        subdistrict: 'ในเมือง',
        district: 'เมืองนครราชสีมา',
        province: 'นครราชสีมา',
        zip_code: '30000',
        num_h: '123/45',
        lat: '14.9738',
        lng: '102.0836',
      };
    },
  },

  // === Orders ===
  orders: {
    // /api/orders
    list: async (): Promise<Order[]> => {
      console.log('[API MOCK] GET /api/orders');

      /*
      const response = await httpClient.get('/api/order/index.php', {
        params: { action: 'views' }
      });
      return response.data;
      */

      return MOCK_ORDERS;
    },

    // /api/orders/place
    place: async (address: {
      num_h: string;
      address: string; // detail
      tambon: string; // subdistrict
      ampher: string; // district
      province: string;
      postcode: string;
      lat?: string;
      long?: string;
    }): Promise<{ st: boolean; docno?: string }> => {
      console.log('[API MOCK] POST /api/orders/place with address:', address);

      /*
      const response = await httpClient.post('/api/order/index.php', {
        action: 'save_order',
        num_h: address.num_h,
        address: address.address,
        tambon: address.tambon,
        ampher: address.ampher,
        province: address.province,
        postcode: address.postcode,
        lat: address.lat || '',
        long: address.long || ''
      });
      return response.data; // { st: true }
      */

      const totalPrice = MOCK_CART.reduce((sum, item) => sum + (item.price * item.amount), 0);
      const newDocno = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
      
      const newOrder: Order = {
        docno: newDocno,
        phone_customer: '0812345678',
        price: totalPrice,
        remark: '',
        docno_address: 'ADDR-' + Math.floor(1000 + Math.random() * 9000),
        st: 1, // รอชำระเงิน
        create_at: new Date().toISOString(),
        list: MOCK_CART.map(item => ({
          doc_order: newDocno,
          docno_product: item.docno,
          name_product: item.name,
          price: item.price,
          amount: item.amount,
          img_primary: item.img_primary,
        })),
      };

      MOCK_ORDERS.unshift(newOrder);
      MOCK_CART = []; // เคลียร์ตะกร้าหลังสั่งซื้อสำเร็จ
      return { st: true, docno: newDocno };
    },

    // /api/orders/upload-pay
    uploadPay: async (docno: string, file: File): Promise<{ msg: string }> => {
      console.log(`[API MOCK] POST /api/orders/upload-pay for docno: ${docno}, file: ${file.name}`);

      /*
      const formData = new FormData();
      formData.append('action', 'upload_pay');
      formData.append('docno', docno);
      formData.append('file', file);

      const response = await httpClient.post('/api/order/index.php', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data; // { msg: 'File uploaded successfully' }
      */

      const order = MOCK_ORDERS.find(o => o.docno === docno);
      if (order) {
        order.st = 2; // เปลี่ยนสถานะเป็น รอผู้ดูแลตรวจสอบหลักฐาน
      }
      return { msg: 'File uploaded successfully' };
    },

    // /api/orders/promptpay-qr
    getPromptPayQrUrl: (docno: string): string => {
      console.log(`[API MOCK] GET /api/orders/promptpay-qr url for docno: ${docno}`);
      // หน้าจอจริงจะโหลด QR Code ผ่าน API ที่สร้างขึ้นใน PHP Backend
      return `${API_URL}/api/promptpay.php?action=promptpay&docno=${docno}`;
    },
  },
};
