
import { useState, useEffect } from 'react'
import {
  Search,
  Plus,
  UserRound,
  Menu,
  ArrowRight,
  Recycle,
  LogOut,
  X,
  Heart,
  Package,
  ShieldCheck,
ShoppingCart,
} from 'lucide-react'

import MyProductsSection from './components/MyProductsSection'
import ProductSection from './components/ProductSection'
import ProductDetail from './components/ProductDetail'
import FavoritesSection from './components/FavoritesSection'
import SellProduct from './components/SellProduct'
import EditProduct from './components/EditProduct'
import Auth from './components/Auth'
import Profile from './components/Profile'
import NotificationBell from './components/NotificationBell'
import Toast from './components/Toast'
import Cart from './components/Cart'
import Orders from './components/Orders'
import AdminLogin from './admin/AdminLogin'
import AdminDashboard from './admin/AdminDashboard'
import { supabase } from './lib/supabase'
import './App.css'

function App() {
  const [search, setSearch] = useState('')
  const [user, setUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showSell, setShowSell] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [productRefresh, setProductRefresh] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [showFavorites, setShowFavorites] = useState(false)
  const [showMyProducts, setShowMyProducts] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [toast, setToast] = useState(null)
  const [showCart, setShowCart] = useState(false)
  const [showOrders, setShowOrders] = useState(false)
const [cartCount, setCartCount] = useState(0)

const showToast = (type, title, message = '') => {
  setToast({
    type,
    title,
    message,
    id: Date.now()
  })
}

const closeToast = () => {
  setToast(null)
}

  const categories = [
    'อุปกรณ์ไอที',
    'หนังสือเรียน',
    'เสื้อผ้า',
    'ของใช้ทั่วไป',
    'อุปกรณ์การเรียน',
    'อื่น ๆ'
  ]

  // โหลดจำนวนสินค้าในตะกร้า
useEffect(() => {
  if (!user?.id) {
    setCartCount(0)
    return
  }

  let mounted = true

  const loadCartCount = async () => {
    const { count, error } = await supabase
      .from('cart_items')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    if (!mounted) return

    if (error) {
      console.error('Cart count error:', error)
      return
    }

    setCartCount(count || 0)
  }

  loadCartCount()

  const channel = supabase
    .channel(`cart-count-${user.id}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'cart_items',
        filter: `user_id=eq.${user.id}`
      },
      () => loadCartCount()
    )
    .subscribe()

  return () => {
    mounted = false
    supabase.removeChannel(channel)
  }
}, [user?.id])
  // ตรวจสอบสถานะการเข้าสู่ระบบ
  useEffect(() => {
    let mounted = true

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      setUser(session?.user ?? null)

      if (event === 'SIGNED_OUT') {
        setShowCart(false)
        setShowSell(false)
        setEditingProduct(null)
        setSelectedProduct(null)
        setShowFavorites(false)
        setShowMyProducts(false)
        setShowProfile(false)
        setMenuOpen(false)
      }
    })

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (!mounted) return

      if (error) {
        console.error('Session error:', error)
        setUser(null)
      } else {
        setUser(data.session?.user ?? null)
      }

      setLoading(false)
    }

    checkSession()

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // ออกจากระบบทุกอุปกรณ์
  // ตรวจสอบสิทธิ์ผู้ดูแลระบบ
useEffect(() => {
  let mounted = true

  const checkAdmin = async () => {
    if (!user) {
      setIsAdmin(false)
      return
    }

    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()

    if (!mounted) return

    if (error) {
      console.error('Admin check error:', error)
      setIsAdmin(false)
      return
    }

    setIsAdmin(!!data)
  }

  checkAdmin()

  return () => {
    mounted = false
  }
}, [user])
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut({
      scope: 'global'
    })

    if (error) {
  console.error('Sign out error:', error)

  showToast(
    'error',
    'ออกจากระบบไม่สำเร็จ',
    'กรุณาลองอีกครั้ง'
  )

  return
}

    setUser(null)
    setShowCart(false)
    setShowSell(false)
    setEditingProduct(null)
    setSelectedProduct(null)
    setShowFavorites(false)
    setShowMyProducts(false)
    setShowProfile(false)
    setMenuOpen(false)
  }

  
  // กลับไปหน้าหลัก
  const handleOpenCart = () => {
    setShowCart(true)
    setShowSell(false)
    setEditingProduct(null)
    setSelectedProduct(null)
    setShowFavorites(false)
    setShowMyProducts(false)
    setShowProfile(false)
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleGoHome = () => {
    setShowCart(false)
    setShowSell(false)
    setEditingProduct(null)
    setSelectedProduct(null)
    setShowFavorites(false)
    setShowMyProducts(false)
    setShowProfile(false)
    setMenuOpen(false)
    setSearch('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

// เปิดหน้าคำสั่งซื้อ
const handleOpenOrders = () => {
  setShowOrders(true)
  setShowCart(false)
  setShowSell(false)
  setEditingProduct(null)
  setSelectedProduct(null)
  setShowFavorites(false)
  setShowMyProducts(false)
  setShowProfile(false)
  setMenuOpen(false)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
  // เปิดหน้าลงขายสินค้า
  const handleSell = () => {
    setShowSell(true)
    setEditingProduct(null)
    setSelectedProduct(null)
    setShowFavorites(false)
    setShowMyProducts(false)
    setShowProfile(false)
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // เมื่อลงขายสินค้าสำเร็จ
  const handleSellSuccess = (product) => {
    setShowSell(false)
    setShowFavorites(false)
    setShowMyProducts(false)
    setShowProfile(false)
    setSelectedProduct(product)
    setProductRefresh((previous) => previous + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // เปิดหน้าแก้ไขสินค้า
  const handleEdit = (product) => {
    setEditingProduct(product)
    setShowSell(false)
    setSelectedProduct(null)
    setShowFavorites(false)
    setShowMyProducts(false)
    setShowProfile(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // เมื่อแก้ไขสินค้าสำเร็จ
  const handleEditSuccess = () => {
    setEditingProduct(null)
    setProductRefresh((previous) => previous + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // เปิดหน้ารายละเอียดสินค้า
  const handleProductClick = (product) => {
    setSelectedProduct(product)
    setShowSell(false)
    setEditingProduct(null)
    setShowFavorites(false)
    setShowMyProducts(false)
    setShowProfile(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // เปิดสินค้าจากการแจ้งเตือน
  const handleNotificationProductClick = async (productId) => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single()

    if (error) {
  console.error('Load notification product error:', error)

  showToast(
    'error',
    'ไม่สามารถเปิดสินค้าได้',
    'สินค้าอาจถูกลบไปแล้วหรือเกิดข้อผิดพลาด'
  )

  return
}

    handleProductClick(data)
  }

  // กลับจากหน้ารายละเอียด
  const handleBackFromDetail = () => {
    setSelectedProduct(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // เปิดหน้าโปรไฟล์
  const handleOpenProfile = () => {
    setShowProfile(true)
    setShowSell(false)
    setEditingProduct(null)
    setSelectedProduct(null)
    setShowFavorites(false)
    setShowMyProducts(false)
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // กลับจากหน้าโปรไฟล์
  const handleBackFromProfile = () => {
    setShowProfile(false)
    setShowSell(false)
    setEditingProduct(null)
    setSelectedProduct(null)
    setShowFavorites(false)
    setShowMyProducts(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ================================
// ADMIN ROUTES
// ================================

const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'

// หน้าเข้าสู่ระบบผู้ดูแล
if (currentPath === '/admin/login') {
  return <AdminLogin />
}

// หน้า Dashboard ผู้ดูแล
if (currentPath === '/admin') {
  return <AdminDashboard />
}
// กำลังตรวจสอบสถานะบัญชี
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFF7FB]">
        <Recycle size={42} className="animate-pulse text-[#D9468C]" />
        <p className="mt-4 text-sm text-[#D9468C]">
          กำลังเตรียม SECOND CHANCE...
        </p>
      </div>
    )
  }

  // ยังไม่ได้เข้าสู่ระบบ
  if (!user) {
    return <Auth onLogin={(loggedInUser) => setUser(loggedInUser)} />
  }
// หน้าคำสั่งซื้อ
if (showOrders) {
  return (
    <Orders
      user={user}
      onBack={() => setShowOrders(false)}
      showToast={showToast}
    />
  )
}
  // หน้าตะกร้าสินค้า
if (showCart) {
  return (
    <>
      <Toast toast={toast} onClose={closeToast} />

      <Cart
        user={user}
        onBack={() => setShowCart(false)}
        showToast={showToast}
        onSuccess={() => {
          setProductRefresh((previous) => previous + 1)
        }}
      />
    </>
  )
}
  // หน้าโปรไฟล์สมาชิก
  if (showProfile) {
    return (
      <Profile
        user={user}
        onBack={handleBackFromProfile}
      />
    )
  }

  // หน้าแก้ไขสินค้า
  if (editingProduct) {
  return (
    <>
      <Toast
        toast={toast}
        onClose={closeToast}
      />

      <EditProduct
        product={editingProduct}
        user={user}
        onCancel={() => setEditingProduct(null)}
        onSuccess={handleEditSuccess}
        showToast={showToast}
      />
    </>
  )
}

  // หน้าลงประกาศขายสินค้า
  if (showSell) {
  return (
    <SellProduct
      user={user}
      onCancel={() => setShowSell(false)}
      onSuccess={handleSellSuccess}
      showToast={showToast}
    />
  )
}

  // หน้ารายละเอียดสินค้า
  if (selectedProduct) {
  return (
    <>
      <Toast
        toast={toast}
        onClose={closeToast}
      />

      <ProductDetail
        product={selectedProduct}
        user={user}
        onBack={handleBackFromDetail}
         onCartUpdated={() => {
    setCartCount((current) => current + 1)
  }}
      />
    </>
  )
}

  // หน้าสินค้าที่ถูกใจ
  if (showFavorites) {
    return (
      <FavoritesSection
        user={user}
        onBack={() => setShowFavorites(false)}
        onProductClick={handleProductClick}
        showToast={showToast}
      />
    )
  }

  // หน้าสินค้าของฉัน
  if (showMyProducts) {
  return (
    <>
      <Toast
        toast={toast}
        onClose={closeToast}
      />

      <MyProductsSection
  user={user}
  onBack={() => setShowMyProducts(false)}
  onEdit={handleEdit}
  onProductClick={handleProductClick}
  showToast={showToast}
/>
    </>
  )
}

  return (
    <div className="min-h-screen bg-[#FFF7FB] text-[#812B53]">

      <Toast
        toast={toast}
        onClose={closeToast}
      />

      {/* Navigation */}
      <nav className="sticky top-0 z-40 border-b border-[#F8D8E7] bg-[#FFF7FB]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          {/* Logo */}
          <button
            type="button"
            onClick={handleGoHome}
            className="flex items-center gap-2"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#812B53] text-[#FFF7FB]">
              <Recycle size={23} />
            </div>

            <div className="text-left">
              <h1 className="text-lg font-bold tracking-wide">
                SECOND CHANCE
              </h1>
              <p className="text-[9px] tracking-[0.2em] text-[#C75B8C]">
                SECOND HAND MARKETPLACE
              </p>
            </div>
          </button>

{/* Desktop Menu */}
<div className="hidden items-center gap-7 md:flex">

  <button
    onClick={handleGoHome}
    className="text-sm font-medium transition hover:text-[#D9468C]"
  >
    หน้าหลัก
  </button>

  <button
    onClick={() => {
      document.getElementById('products')?.scrollIntoView({
        behavior: 'smooth'
      })
    }}
    className="text-sm font-medium transition hover:text-[#D9468C]"
  >
    สินค้าทั้งหมด
  </button>

<button
  onClick={handleOpenOrders}
  className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium transition hover:text-[#D9468C]"
>
  <Package size={17} className="shrink-0" />
  คำสั่งซื้อ
</button>
  <button
    onClick={handleOpenProfile}
    className="flex items-center gap-2 text-sm font-medium transition hover:text-[#D9468C]"
  >
    <UserRound size={17} />
    โปรไฟล์ของฉัน 
  </button>
{isAdmin && (
  <button
    onClick={() => {
      window.location.href = '/admin'
    }}
    className="flex items-center gap-2 text-sm font-semibold text-[#D9468C] transition hover:text-[#812B53]"
  >
    <ShieldCheck size={17} />
    Admin
  </button>
)}
</div>


          {/* Right Navigation */}
          <div className="relative flex items-center gap-3">

            {/* Shopping Cart */}
<button
  type="button"
  onClick={handleOpenCart}
  className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#812B53] transition hover:bg-[#F8D8E7]"
  aria-label="ตะกร้าสินค้า"
>
  <ShoppingCart size={21} />

  {cartCount > 0 && (
    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D9468C] px-1 text-[10px] font-bold text-white">
      {cartCount > 99 ? '99+' : cartCount}
    </span>
  )}
</button>
            {/* Notification Bell */}
            <NotificationBell
              user={user}
              onProductClick={handleNotificationProductClick}
              onOrdersClick={handleOpenOrders}
            />


            {/* Member Name */}
            <div className="hidden items-center gap-2 rounded-full bg-[#F8D8E7] px-3 py-2 sm:flex">
              <UserRound size={17} />
              <span className="max-w-[130px] truncate text-xs">
                {user.user_metadata?.display_name ||
                  user.user_metadata?.student_id ||
                  'สมาชิก'}
              </span>
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-xl p-2 transition hover:bg-[#F8D8E7] md:hidden"
              aria-label="Open menu"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>



            {/* Desktop Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-2 rounded-xl border border-[#F8D8E7] px-3 py-2 text-sm text-[#D9468C] transition hover:bg-[#F8D8E7] sm:flex"
            >
              <LogOut size={16} />
              ออกจากระบบ
            </button>

                       {/* Mobile Menu */}
{menuOpen && (
  <div className="absolute right-0 top-14 z-50 max-h-[75vh] w-64 overflow-y-auto rounded-2xl border border-[#F8D8E7] bg-white p-3 shadow-xl md:hidden">

    <p className="mb-3 break-all border-b border-[#F8D8E7] px-3 pb-3 text-xs text-gray-500">
      {user.user_metadata?.display_name ||
        user.user_metadata?.student_id ||
        'สมาชิก'}
    </p>

    {/* หน้าหลัก */}
    <button
      onClick={handleGoHome}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[#FFF7FB]"
    >
      <Recycle size={18} />
      หน้าหลัก
    </button>

    {/* สินค้าทั้งหมด */}
    <button
      onClick={() => {
        handleGoHome()
        setTimeout(() => {
          document.getElementById('products')?.scrollIntoView({
            behavior: 'smooth'
          })
        }, 100)
      }}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[#FFF7FB]"
    >
      <Search size={18} />
      สินค้าทั้งหมด
    </button>

    {/* สินค้าที่ถูกใจ */}
    <button
      onClick={() => {
        setShowFavorites(true)
        setShowMyProducts(false)
        setShowProfile(false)
        setShowSell(false)
        setShowCart(false)
        setShowOrders(false)
        setSelectedProduct(null)
        setEditingProduct(null)
        setMenuOpen(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[#FFF7FB]"
    >
      <Heart size={18} />
      สินค้าที่ถูกใจ
    </button>

    {/* สินค้าของฉัน */}
    <button
      onClick={() => {
        setShowMyProducts(true)
        setShowFavorites(false)
        setShowProfile(false)
        setShowSell(false)
        setShowCart(false)
        setShowOrders(false)
        setSelectedProduct(null)
        setEditingProduct(null)
        setMenuOpen(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[#FFF7FB]"
    >
      <Package size={18} />
      สินค้าของฉัน
    </button>

    {/* คำสั่งซื้อ */}
    <button
      onClick={handleOpenOrders}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[#FFF7FB]"
    >
      <ShoppingCart size={18} />
      คำสั่งซื้อ
    </button>

    {/* โปรไฟล์ */}
    <button
      onClick={handleOpenProfile}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[#FFF7FB]"
    >
      <UserRound size={18} />
      โปรไฟล์ของฉัน
    </button>

    {/* Admin */}
    {isAdmin && (
      <button
        onClick={() => {
          window.location.href = '/admin'
        }}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[#D9468C] hover:bg-[#FFF7FB]"
      >
        <ShieldCheck size={18} />
        Admin
      </button>
    )}

    {/* ลงขายสินค้า */}
    <button
      onClick={handleSell}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[#FFF7FB]"
    >
      <Plus size={18} />
      ลงขายสินค้า
    </button>

    {/* ออกจากระบบ */}
    <button
      onClick={handleLogout}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-red-500 hover:bg-red-50"
    >
      <LogOut size={18} />
      ออกจากระบบ
    </button>

  </div>
)}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#812B53]">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#D9468C]/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[#FF91BD]/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 md:grid-cols-2 md:py-28">

          {/* Hero Text */}
          <div>
            <span className="inline-block rounded-full border border-[#FF91BD]/40 px-4 py-2 text-xs tracking-[0.2em] text-[#F8D8E7]">
              GIVE ITEMS A NEW LIFE
            </span>

            <h2 className="mt-7 text-4xl font-bold leading-tight text-[#FFF7FB] md:text-6xl">
              ของที่ไม่ใช้
              <br />
              อาจมีค่า
              <br />
              <span className="text-[#FF91BD]">สำหรับใครอีกคน</span>
            </h2>

            <p className="mt-6 max-w-md text-sm leading-7 text-[#F8D8E7] md:text-base">
              พื้นที่ซื้อขายสินค้ามือสองสำหรับนักศึกษา
              ส่งต่อของดีในราคาที่เข้าถึงได้
              ให้ทุกสิ่งมีโอกาสเริ่มต้นใหม่อีกครั้ง
            </p>

            <button
              onClick={() => {
                document.getElementById('products')?.scrollIntoView({
                  behavior: 'smooth'
                })
              }}
              className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#FF91BD] px-6 py-3.5 text-sm font-semibold text-[#812B53] transition hover:bg-[#F8D8E7]"
            >
              เลือกชมสินค้า
              <ArrowRight size={18} />
            </button>
          </div>

          {/* Hero Menu Cards */}
          <div className="relative hidden md:block">
            <div className="rounded-[2rem] border border-[#FF91BD]/30 bg-[#FFF7FB]/10 p-5 backdrop-blur-sm">
              <div className="grid grid-cols-2 gap-4">

                {/* ลงขายสินค้า */}
                <button
                  type="button"
                  onClick={handleSell}
                  className="group flex aspect-square flex-col items-center justify-center rounded-2xl bg-[#F8D8E7] text-[#812B53] transition duration-300 hover:-translate-y-1 hover:bg-[#FFB5D1] hover:shadow-xl"
                >
                  <Plus size={48} strokeWidth={1.5} className="transition group-hover:scale-110" />
                  <span className="mt-3 text-base font-semibold">
                    ลงขายสินค้า
                  </span>
                  <span className="mt-1 text-xs opacity-70">
                    ส่งต่อสิ่งของให้คนอื่น
                  </span>
                </button>

                {/* สินค้าของฉัน */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMyProducts(true)
                    setShowFavorites(false)
                    setShowProfile(false)
                    setShowSell(false)
                    setSelectedProduct(null)
                    setEditingProduct(null)
                    setMenuOpen(false)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="group flex aspect-square flex-col items-center justify-center rounded-2xl bg-[#FF91BD] text-[#812B53] transition duration-300 hover:-translate-y-1 hover:bg-[#FFB5D1] hover:shadow-xl"
                >
                  <Package size={48} strokeWidth={1.5} className="transition group-hover:scale-110" />
                  <span className="mt-3 text-base font-semibold">
                    สินค้าของฉัน
                  </span>
                  <span className="mt-1 text-xs opacity-70">
                    จัดการประกาศขายสินค้า
                  </span>
                </button>

                {/* สินค้าที่ถูกใจ */}
                <button
                  type="button"
                  onClick={() => {
                    setShowFavorites(true)
                    setShowMyProducts(false)
                    setShowProfile(false)
                    setShowSell(false)
                    setSelectedProduct(null)
                    setEditingProduct(null)
                    setMenuOpen(false)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="group col-span-2 flex items-center justify-between gap-4 rounded-2xl bg-[#FFF7FB] p-6 text-left text-[#812B53] transition duration-300 hover:-translate-y-1 hover:bg-[#FCE4EF] hover:shadow-xl"
                >
                  <div>
                    <p className="text-xs tracking-widest text-[#C75B8C]">
                      YOUR FAVORITE ITEMS
                    </p>
                    <h3 className="mt-2 text-xl font-bold">
                      สินค้าที่ถูกใจ
                    </h3>
                    <p className="mt-1 text-sm text-[#C75B8C]">
                      รวมสินค้าที่คุณชื่นชอบไว้ที่นี่
                    </p>
                  </div>

                  <Heart size={42} strokeWidth={1.5} className="shrink-0 text-[#D9468C] transition group-hover:scale-110" />
                </button>

              </div>
            </div>
          </div>

        </div>
      </section>


      {/* Search and Categories */}
      <section className="mx-auto max-w-7xl px-5 pt-12">

        <div className="mx-auto max-w-2xl">
          <div className="flex items-center gap-3 rounded-2xl border border-[#F8D8E7] bg-white px-5 py-4 shadow-sm focus-within:border-[#FF91BD]">
            <Search size={21} className="shrink-0 text-[#C75B8C]" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาสินค้าที่คุณกำลังมองหา..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />

            {search && (
              <button
                onClick={() => setSearch('')}
                className="text-gray-400 hover:text-[#812B53]"
                aria-label="ล้างคำค้นหา"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-8">
          <p className="mb-4 text-center text-xs font-medium tracking-widest text-[#C75B8C]">
            EXPLORE CATEGORIES
          </p>

          <div className="flex flex-wrap justify-center gap-3">

            <button
              onClick={() => setSearch('')}
              className={`rounded-full border px-5 py-2.5 text-sm transition ${
                search === ''
                  ? 'border-[#812B53] bg-[#812B53] text-white'
                  : 'border-[#F8D8E7] bg-white hover:bg-[#F8D8E7]'
              }`}
            >
              ทั้งหมด
            </button>

            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSearch(category)}
                className={`rounded-full border px-5 py-2.5 text-sm transition ${
                  search === category
                    ? 'border-[#812B53] bg-[#812B53] text-white'
                    : 'border-[#F8D8E7] bg-white hover:bg-[#F8D8E7]'
                }`}
              >
                {category}
              </button>
            ))}

          </div>
        </div>
      </section>

      {/* Product List */}
      <ProductSection
        search={search}
        refreshKey={productRefresh}
        user={user}
        onEdit={handleEdit}
        onProductClick={handleProductClick}
        showToast={showToast}
      />

      {/* Footer */}
      <footer className="mt-12 bg-[#812B53] text-[#F8D8E7]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-5 py-10 text-center md:flex-row md:text-left">

          <div>
            <div className="flex items-center justify-center gap-2 md:justify-start">
              <Recycle size={23} />
              <span className="font-bold tracking-wider">
                SECOND CHANCE
              </span>
            </div>

            <p className="mt-2 text-xs text-[#FF91BD]">
              GIVE ITEMS A NEW LIFE
            </p>
          </div>

          <p className="text-xs text-[#FF91BD]">
            © 2026 SECOND CHANCE. All rights reserved.
          </p>

        </div>
      </footer>

    </div>
  )
}

export default App
