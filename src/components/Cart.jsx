
import { useEffect, useState } from 'react'
import {
  ShoppingCart,
  Trash2,
  ArrowLeft,
  ShoppingBag,
  Package,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Recycle,
  X,
  ShieldCheck,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Cart({ user, onBack, showToast, onSuccess }) {
  const [items, setItems] = useState([])
  const [imageUrls, setImageUrls] = useState({})
  const [loading, setLoading] = useState(true)
  const [checkingOut, setCheckingOut] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [showConfirm, setShowConfirm] = useState(false)

  const loadCart = async () => {
    if (!user) {
      setLoading(false)
      return
    }

    setLoading(true)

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
          image_url,
          image_urls,
          status,
          user_id
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Load cart error:', error)
      showToast?.('error', 'โหลดตะกร้าไม่สำเร็จ', 'กรุณาลองใหม่อีกครั้ง')
      setItems([])
    } else {
      setItems(data || [])
    }

    setLoading(false)
  }

  const loadProductImage = async (product) => {
    const paths = Array.isArray(product?.image_urls) && product.image_urls.length
      ? product.image_urls
      : product?.image_url
        ? [product.image_url]
        : []

    if (!paths.length) return ''

    const path = paths[0]

    if (typeof path !== 'string') return ''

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

  useEffect(() => {
    loadCart()
  }, [user?.id])

  useEffect(() => {
    let active = true

    const loadImages = async () => {
      const entries = await Promise.all(
        items.map(async (item) => [
          item.id,
          item.products ? await loadProductImage(item.products) : '',
        ])
      )

      if (active) {
        setImageUrls(Object.fromEntries(entries))
      }
    }

    if (items.length > 0) {
      loadImages()
    } else {
      setImageUrls({})
    }

    return () => {
      active = false
    }
  }, [items])

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString('th-TH')

  const availableItems = items.filter(
    (item) => item.products?.status === 'available'
  )

  const unavailableItems = items.filter(
    (item) => item.products?.status !== 'available'
  )

  const total = availableItems.reduce(
    (sum, item) => sum + Number(item.products?.price || 0),
    0
  )

  const handleRemove = async (cartItemId) => {
    setRemovingId(cartItemId)

    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', cartItemId)
      .eq('user_id', user.id)

    if (error) {
      console.error('Remove cart item error:', error)
      showToast?.('error', 'นำสินค้าออกไม่สำเร็จ', 'กรุณาลองอีกครั้ง')
    } else {
      setItems((previous) =>
        previous.filter((item) => item.id !== cartItemId)
      )
      showToast?.('success', 'นำสินค้าออกแล้ว', '')
    }

    setRemovingId(null)
  }

  const handleCheckout = async () => {
    if (availableItems.length === 0 || unavailableItems.length > 0) {
      showToast?.('error', 'ไม่มีสินค้าที่พร้อมสั่งซื้อ', 'กรุณาตรวจสอบสินค้าในตะกร้า')
      return
    }

    setCheckingOut(true)

    const { data, error } = await supabase.rpc('checkout_cart')

    if (error) {
      console.error('Checkout error:', error)
      showToast?.(
        'error',
        'สั่งซื้อไม่สำเร็จ',
        error.message || 'กรุณาตรวจสอบสินค้าแล้วลองอีกครั้ง'
      )
      setCheckingOut(false)
      return
    }

    if (!data?.success) {
      showToast?.(
        'error',
        'สั่งซื้อไม่สำเร็จ',
        data?.message || 'กรุณาลองอีกครั้ง'
      )
      setCheckingOut(false)
      return
    }

    setShowConfirm(false)
    setItems([])

    showToast?.(
      'success',
      'ส่งคำสั่งซื้อสำเร็จแล้ว!',
      'รอผู้ขายตอบรับคำสั่งซื้อได้เลย'
    )

    setCheckingOut(false)
    onSuccess?.(data)
  }

  return (
    <div className="min-h-screen bg-[#FFF7FB] text-[#812B53]">
      <header className="sticky top-0 z-30 border-b border-[#F8D8E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-5 py-4">
          <button
            onClick={onBack}
            className="rounded-xl p-2 transition hover:bg-[#FCE4EF]"
            aria-label="กลับ"
          >
            <ArrowLeft size={22} />
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#812B53] text-white">
              <ShoppingCart size={21} />
            </div>
            <div>
              <h1 className="text-lg font-bold">ตะกร้าสินค้าของฉัน</h1>
              <p className="text-xs text-[#C75B8C]">
                SECOND CHANCE MARKETPLACE
              </p>
            </div>
          </div>

          <span className="ml-auto rounded-full bg-[#F8D8E7] px-3 py-1 text-xs font-semibold">
            {items.length} รายการ
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">
        <div className="mb-7">
          <h2 className="text-2xl font-bold">สินค้าที่เลือกไว้ 🛍️</h2>
          <p className="mt-2 text-sm text-[#C75B8C]">
            ตรวจสอบสินค้าและยอดรวมก่อนยืนยันคำสั่งซื้อ
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center">
            <Loader2 size={36} className="animate-spin text-[#D9468C]" />
            <p className="mt-4 text-sm text-[#C75B8C]">
              กำลังโหลดตะกร้าสินค้า...
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-[#F8D8E7] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#FCE4EF] text-[#D9468C]">
              <ShoppingBag size={38} />
            </div>
            <h3 className="mt-6 text-xl font-bold">
              ยังไม่มีสินค้าในตะกร้า
            </h3>
            <p className="mt-2 text-sm text-[#C75B8C]">
              ลองเลือกสินค้าที่ถูกใจแล้วเพิ่มลงตะกร้ากันนะ
            </p>
            <button
              onClick={onBack}
              className="mt-7 rounded-xl bg-[#812B53] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#D9468C]"
            >
              เลือกชมสินค้า
            </button>
          </div>
        ) : (
          <div className="grid gap-7 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4">
              {items.map((item) => {
                const product = item.products
                const available = product?.status === 'available'
                const image = imageUrls[item.id]

                return (
                  <div
                    key={item.id}
                    className={`flex gap-4 rounded-2xl border bg-white p-4 shadow-sm ${
                      available ? 'border-[#F8D8E7]' : 'border-red-200 opacity-70'
                    }`}
                  >
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#FCE4EF]">
                      {image ? (
                        <img
                          src={image}
                          alt={product?.title || 'สินค้า'}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[#D9468C]">
                          <Package size={32} />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 font-semibold">
                        {product?.title || 'สินค้านี้ไม่มีอยู่แล้ว'}
                      </h3>
                      <p className="mt-2 text-lg font-bold text-[#D9468C]">
                        ฿{formatPrice(product?.price)}
                      </p>

                      {available ? (
                        <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle2 size={14} />
                          พร้อมสั่งซื้อ
                        </div>
                      ) : (
                        <div className="mt-2 flex items-center gap-1 text-xs text-red-500">
                          <AlertCircle size={14} />
                          สินค้าไม่พร้อมจำหน่ายแล้ว
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleRemove(item.id)}
                      disabled={removingId === item.id}
                      className="self-start rounded-xl p-2 text-[#C75B8C] transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                      aria-label="นำสินค้าออกจากตะกร้า"
                    >
                      {removingId === item.id ? (
                        <Loader2 size={19} className="animate-spin" />
                      ) : (
                        <Trash2 size={19} />
                      )}
                    </button>
                  </div>
                )
              })}

              {unavailableItems.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                  มีสินค้าบางรายการที่ไม่พร้อมจำหน่ายแล้ว
                  กรุณานำสินค้าเหล่านั้นออกจากตะกร้าก่อนสั่งซื้อ
                </div>
              )}
            </div>

            <aside className="h-fit rounded-2xl border border-[#F8D8E7] bg-white p-5 shadow-sm lg:sticky lg:top-24">
              <h3 className="text-lg font-bold">สรุปคำสั่งซื้อ</h3>

              <div className="mt-5 flex justify-between text-sm">
                <span className="text-[#C75B8C]">สินค้าพร้อมสั่งซื้อ</span>
                <span className="font-semibold">{availableItems.length} รายการ</span>
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span className="text-[#C75B8C]">ค่าจัดส่ง</span>
                <span className="text-[#C75B8C]">ตกลงกับผู้ขาย</span>
              </div>

              <div className="my-5 border-t border-dashed border-[#F8D8E7]" />

              <div className="flex items-center justify-between">
                <span className="font-semibold">ยอดรวมสินค้า</span>
                <span className="text-2xl font-bold text-[#D9468C]">
                  ฿{formatPrice(total)}
                </span>
              </div>

              <div className="mt-5 rounded-xl bg-[#FFF7FB] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <CheckCircle2 size={17} className="text-[#D9468C]" />
                  ชำระเงินสดเมื่อได้รับสินค้า
                </div>
                <p className="mt-2 text-xs leading-5 text-[#C75B8C]">
                  ไม่มีการชำระเงินออนไลน์ กรุณานัดหมายการรับสินค้ากับผู้ขาย
                </p>
              </div>

              <button
                onClick={() => setShowConfirm(true)}
                disabled={
                  checkingOut ||
                  availableItems.length === 0 ||
                  unavailableItems.length > 0
                }
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#812B53] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#D9468C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                ยืนยันคำสั่งซื้อ
                <ArrowLeft size={17} className="rotate-180" />
              </button>

              <p className="mt-3 text-center text-[11px] text-[#C75B8C]">
                <Recycle size={12} className="mr-1 inline" />
                ส่งต่อของดีให้มีโอกาสเริ่มต้นใหม่
              </p>
            </aside>
          </div>
        )}
      </main>

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#492638]/50 px-4 py-6 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-[#F8D8E7] bg-white p-6 shadow-2xl">
            <button
              onClick={() => setShowConfirm(false)}
              disabled={checkingOut}
              className="absolute right-4 top-4 rounded-full p-2 text-[#C75B8C] transition hover:bg-[#FCE4EF]"
              aria-label="ปิดหน้าต่าง"
            >
              <X size={20} />
            </button>

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FCE4EF] text-[#D9468C]">
              <ShoppingBag size={30} />
            </div>

            <h3 className="mt-4 text-center text-xl font-bold">
              ยืนยันคำสั่งซื้อ 💗
            </h3>
            <p className="mt-2 text-center text-sm text-[#C75B8C]">
              ตรวจสอบรายละเอียดก่อนสั่งซื้ออีกครั้งนะ
            </p>

            <div className="mt-6 rounded-2xl bg-[#FFF7FB] p-4">
              <div className="flex justify-between text-sm">
                <span className="text-[#C75B8C]">จำนวนสินค้า</span>
                <span className="font-semibold">{availableItems.length} รายการ</span>
              </div>
              <div className="mt-3 flex justify-between">
                <span className="font-semibold">ยอดรวมสินค้า</span>
                <span className="text-xl font-bold text-[#D9468C]">
                  ฿{formatPrice(total)}
                </span>
              </div>
              <div className="mt-3 border-t border-[#F8D8E7] pt-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck size={17} className="text-[#D9468C]" />
                  ชำระเงินสดเมื่อได้รับสินค้า
                </div>
                <p className="mt-1 text-xs text-[#C75B8C]">
                  ไม่มีการตัดเงินหรือชำระเงินออนไลน์
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={checkingOut}
                className="rounded-xl border border-[#F0BBD2] px-4 py-3 text-sm font-semibold text-[#812B53] transition hover:bg-[#FFF7FB] disabled:opacity-50"
              >
                กลับไปแก้ไข
              </button>
              <button
                onClick={handleCheckout}
                disabled={checkingOut}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#812B53] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#D9468C] disabled:opacity-60"
              >
                {checkingOut ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    กำลังสั่งซื้อ
                  </>
                ) : (
                  'ยืนยันสั่งซื้อ'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
