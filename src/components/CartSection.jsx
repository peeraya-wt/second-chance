
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ShoppingCart,
  Trash2,
  Package,
  ShoppingBag,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Store,
  Heart
} from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function CartSection({ user, onBack, onCheckoutSuccess }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [removingId, setRemovingId] = useState(null)
  const [checkingOut, setCheckingOut] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString('th-TH', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    })

  // โหลดสินค้าในตะกร้า
  const fetchCart = async () => {
    setLoading(true)
    setFeedback(null)

    const { data, error } = await supabase
      .from('cart_items')
      .select(`
        id,
        product_id,
        created_at,
        products (
          id,
          title,
          price,
          status,
          image_url,
          image_urls,
          user_id
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Fetch cart error:', error)
      setFeedback({
        type: 'error',
        message: 'ไม่สามารถโหลดตะกร้าสินค้าได้ กรุณาลองใหม่'
      })
      setItems([])
      setLoading(false)
      return
    }

    const cartItems = (data || []).map((item) => ({
      ...item,
      product: Array.isArray(item.products)
        ? item.products[0]
        : item.products
    })).filter((item) => item.product)

    setItems(cartItems)
    setLoading(false)
  }

  useEffect(() => {
    if (user?.id) {
      fetchCart()
    }
  }, [user?.id])

  // สร้าง URL รูปภาพสินค้า
  const getImageUrl = async (product) => {
    const path = product.image_urls?.length
      ? product.image_urls[0]
      : product.image_url

    if (!path) return ''

    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path
    }

    const { data, error } = await supabase.storage
      .from('product-images')
      .createSignedUrl(path, 3600)

    if (error) {
      console.error('Cart image error:', error)
      return ''
    }

    return data?.signedUrl || ''
  }

  // ลบสินค้าออกจากตะกร้า
  const handleRemove = async (cartItemId) => {
    setRemovingId(cartItemId)
    setFeedback(null)

    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', cartItemId)
      .eq('user_id', user.id)

    if (error) {
      console.error('Remove cart item error:', error)
      setFeedback({
        type: 'error',
        message: 'ลบสินค้าไม่สำเร็จ กรุณาลองอีกครั้ง'
      })
    } else {
      setItems((current) =>
        current.filter((item) => item.id !== cartItemId)
      )
    }

    setRemovingId(null)
  }

  // ยืนยันคำสั่งซื้อ
  const handleCheckout = async () => {
    if (!items.length || checkingOut) return

    const unavailableItems = items.filter(
      (item) => item.product?.status !== 'available'
    )

    if (unavailableItems.length > 0) {
      setFeedback({
        type: 'error',
        message: 'มีสินค้าบางรายการไม่พร้อมขาย กรุณาตรวจสอบตะกร้าก่อน'
      })
      await fetchCart()
      return
    }

    const confirmed = window.confirm(
      `ยืนยันสั่งซื้อสินค้า ${items.length} รายการ รวม ฿${formatPrice(total)} โดยชำระเงินสดเมื่อได้รับสินค้าใช่หรือไม่?`
    )

    if (!confirmed) return

    setCheckingOut(true)
    setFeedback(null)

    try {
      const { data, error } = await supabase.rpc('checkout_cart')

      if (error) throw error

      if (!data?.success) {
        throw new Error(data?.message || 'ไม่สามารถสร้างคำสั่งซื้อได้')
      }

      setItems([])

      setFeedback({
        type: 'success',
        message: 'สั่งซื้อสำเร็จแล้ว! กรุณารอผู้ขายตอบรับคำสั่งซื้อ 💗'
      })

      if (onCheckoutSuccess) {
        onCheckoutSuccess(data)
      }
    } catch (error) {
      console.error('Checkout error:', error)

      setFeedback({
        type: 'error',
        message: error.message || 'สั่งซื้อไม่สำเร็จ กรุณาลองอีกครั้ง'
      })

      await fetchCart()
    } finally {
      setCheckingOut(false)
    }
  }

  const total = items.reduce(
    (sum, item) => sum + Number(item.product?.price || 0),
    0
  )

  return (
    <main className="min-h-screen bg-[#FFF7FB] px-5 py-8">
      <div className="mx-auto max-w-5xl">

        {/* ปุ่มกลับ */}
        <button
          type="button"
          onClick={onBack}
          className="mb-7 flex items-center gap-2 text-sm font-medium text-[#C75B8C] transition hover:text-[#812B53]"
        >
          <ArrowLeft size={19} />
          กลับไปเลือกสินค้า
        </button>

        {/* หัวข้อ */}
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D9468C]">
            YOUR SHOPPING CART
          </p>

          <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold text-[#812B53] md:text-3xl">
            <ShoppingCart size={30} />
            ตะกร้าสินค้าของฉัน
          </h1>

          <p className="mt-2 text-sm text-[#C75B8C]">
            ตรวจสอบสินค้าก่อนยืนยันคำสั่งซื้อ
          </p>
        </div>

        {/* กำลังโหลด */}
        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center">
            <Loader2 size={38} className="animate-spin text-[#D9468C]" />
            <p className="mt-4 text-sm text-[#C75B8C]">
              กำลังโหลดตะกร้าสินค้า...
            </p>
          </div>
        ) : items.length === 0 ? (
          /* ตะกร้าว่าง */
          <div className="rounded-3xl border border-[#F3C9DC] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#FCEAF2] text-[#D9468C]">
              <ShoppingBag size={43} strokeWidth={1.4} />
            </div>

            <h2 className="mt-6 text-xl font-bold text-[#812B53]">
              ตะกร้าของคุณยังว่างอยู่
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              ลองเลือกสินค้าที่ถูกใจแล้วเพิ่มลงตะกร้ากันนะ 💗
            </p>

            <button
              type="button"
              onClick={onBack}
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#D9468C] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#B92F70]"
            >
              <ShoppingBag size={18} />
              เลือกชมสินค้า
            </button>
          </div>
        ) : (
          <div className="grid items-start gap-7 lg:grid-cols-[1fr_340px]">

            {/* รายการสินค้า */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-[#812B53]">
                  รายการสินค้า
                </h2>

                <span className="rounded-full bg-[#FCEAF2] px-3 py-1 text-xs font-medium text-[#C75B8C]">
                  {items.length} รายการ
                </span>
              </div>

              {items.map((item) => (
                <CartItem
                  key={item.id}
                  item={item}
                  removing={removingId === item.id}
                  onRemove={handleRemove}
                  formatPrice={formatPrice}
                  getImageUrl={getImageUrl}
                />
              ))}
            </section>

            {/* สรุปคำสั่งซื้อ */}
            <aside className="rounded-3xl border border-[#F3C9DC] bg-white p-6 shadow-sm lg:sticky lg:top-24">
              <h2 className="text-lg font-bold text-[#812B53]">
                สรุปคำสั่งซื้อ
              </h2>

              <div className="my-5 border-t border-[#F3C9DC]" />

              <div className="flex justify-between text-sm text-gray-600">
                <span>จำนวนสินค้า</span>
                <span>{items.length} รายการ</span>
              </div>

              <div className="mt-4 flex justify-between text-sm text-gray-600">
                <span>ยอดรวมสินค้า</span>
                <span>฿{formatPrice(total)}</span>
              </div>

              <div className="my-5 border-t border-[#F3C9DC]" />

              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#812B53]">
                  ยอดรวมทั้งหมด
                </span>

                <span className="text-2xl font-bold text-[#D9468C]">
                  ฿{formatPrice(total)}
                </span>
              </div>

              <div className="mt-5 rounded-2xl bg-[#FFF0F5] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#812B53]">
                  <Store size={18} />
                  วิธีชำระเงิน
                </div>

                <p className="mt-2 text-xs leading-6 text-[#C75B8C]">
                  ชำระด้วยเงินสดเมื่อได้รับสินค้า
                  ไม่ต้องชำระเงินออนไลน์
                </p>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={checkingOut || items.length === 0}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#D9468C] px-5 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#B92F70] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {checkingOut ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    กำลังยืนยันคำสั่งซื้อ...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={19} />
                    ยืนยันคำสั่งซื้อ
                  </>
                )}
              </button>

              <p className="mt-3 text-center text-[11px] leading-5 text-gray-400">
                สินค้าจะถูกจองเมื่อยืนยันคำสั่งซื้อสำเร็จ
              </p>
            </aside>
          </div>
        )}

        {/* ข้อความแจ้งผล */}
        {feedback && (
          <div
            className={`mt-6 flex items-start gap-3 rounded-2xl p-4 text-sm leading-6 ${
              feedback.type === 'success'
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-600'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
            )}

            <p>{feedback.message}</p>
          </div>
        )}

        <div className="mt-10 text-center text-xs tracking-widest text-[#D9468C]">
          GIVE ITEMS A NEW LIFE
          <Heart size={13} className="ml-1 inline" />
        </div>

      </div>
    </main>
  )
}

// การ์ดสินค้าแต่ละรายการ
function CartItem({ item, removing, onRemove, formatPrice, getImageUrl }) {
  const [imageUrl, setImageUrl] = useState('')

  const product = item.product

  useEffect(() => {
    let active = true

    const loadImage = async () => {
      const url = await getImageUrl(product)
      if (active) setImageUrl(url)
    }

    loadImage()

    return () => {
      active = false
    }
  }, [product?.id])

  const available = product.status === 'available'

  return (
    <article className="flex gap-4 rounded-3xl border border-[#F3C9DC] bg-white p-4 shadow-sm">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#FCEAF2] sm:h-32 sm:w-32">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <Package size={35} className="text-[#D9468C]" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <h3 className="line-clamp-2 text-sm font-semibold leading-6 text-[#812B53] sm:text-base">
            {product.title}
          </h3>

          <p className="mt-2 text-lg font-bold text-[#D9468C]">
            ฿{formatPrice(product.price)}
          </p>

          <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-[10px] ${
            available
              ? 'bg-green-50 text-green-700'
              : 'bg-orange-50 text-orange-600'
          }`}>
            {available ? 'พร้อมขาย' : product.status === 'sold' ? 'ขายแล้ว' : 'มีผู้จองแล้ว'}
          </span>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            disabled={removing}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-red-500 transition hover:bg-red-50 disabled:opacity-50"
          >
            {removing ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Trash2 size={15} />
            )}
            ลบออก
          </button>
        </div>
      </div>
    </article>
  )
}
