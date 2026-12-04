
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Tag,
  UserRound,
  Image as ImageIcon,
  Phone,
  MessageCircle,
  ShoppingCart,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function ProductDetail({ product, user, onBack, onCartUpdated }) {
  const [images, setImages] = useState([])
  const [activeImage, setActiveImage] = useState(0)
  const [loadingImages, setLoadingImages] = useState(true)
  const [seller, setSeller] = useState(null)
  const [addingToCart, setAddingToCart] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const conditionLabel = {
    new: 'มือหนึ่ง',
    like_new: 'เหมือนใหม่',
    good: 'สภาพดี',
    fair: 'พอใช้'
  }

  const formatPrice = (price) =>
    Number(price).toLocaleString('th-TH', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    })

  // โหลดรูปภาพทั้งหมดของสินค้า
  useEffect(() => {
    let active = true

    const loadImages = async () => {
      setLoadingImages(true)

      const paths = product.image_urls?.length
        ? product.image_urls
        : product.image_url
          ? [product.image_url]
          : []

      const results = await Promise.all(
        paths.map(async (path) => {
          if (
            path.startsWith('http://') ||
            path.startsWith('https://')
          ) {
            return path
          }

          const { data, error } = await supabase.storage
            .from('product-images')
            .createSignedUrl(path, 3600)

          if (error) {
            console.error('Product image error:', error)
            return ''
          }

          return data.signedUrl
        })
      )

      if (active) {
        setImages(results.filter(Boolean))
        setActiveImage(0)
        setLoadingImages(false)
      }
    }

    loadImages()

    return () => {
      active = false
    }
  }, [product])

  // โหลดข้อมูลโปรไฟล์ผู้ขาย
  useEffect(() => {
    let active = true

    const loadSeller = async () => {
      setSeller(null)

      if (!product?.user_id) return

      const { data, error } = await supabase
        .from('seller_public_profiles')
        .select('user_id, display_name, avatar_url')
        .eq('user_id', product.user_id)
        .maybeSingle()

      if (error) {
        console.error('Seller profile error:', error)
        return
      }

      if (active) {
        setSeller(data)
      }
    }

    loadSeller()

    return () => {
      active = false
    }
  }, [product?.user_id])

  // เพิ่มสินค้าลงตะกร้า
  const handleAddToCart = async () => {
    setFeedback(null)

    if (!user?.id) {
      setFeedback({
        type: 'error',
        message: 'กรุณาเข้าสู่ระบบก่อนเพิ่มสินค้า'
      })
      return
    }

    if (user.id === product.user_id) {
      setFeedback({
        type: 'error',
        message: 'ไม่สามารถเพิ่มสินค้าของตัวเองลงตะกร้าได้'
      })
      return
    }

    if (product.status !== 'available') {
      setFeedback({
        type: 'error',
        message: 'สินค้านี้ไม่พร้อมขายแล้ว'
      })
      return
    }

    setAddingToCart(true)

    try {
      const { data, error } = await supabase.rpc('add_to_cart', {
        target_product_id: product.id
      })

      if (error) throw error

      if (!data?.success) {
        throw new Error(data?.message || 'ไม่สามารถเพิ่มสินค้าได้')
      }
      if (onCartUpdated) {
  onCartUpdated()
}

      setFeedback({
        type: 'success',
        message: 'เพิ่มสินค้าลงตะกร้าเรียบร้อยแล้ว 💗'
      })
    } catch (error) {
      console.error('Add to cart error:', error)

      setFeedback({
        type: 'error',
        message: error.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่'
      })
    } finally {
      setAddingToCart(false)
    }
  }

  const previousImage = () => {
    setActiveImage((current) =>
      current === 0 ? images.length - 1 : current - 1
    )
  }

  const nextImage = () => {
    setActiveImage((current) =>
      current === images.length - 1 ? 0 : current + 1
    )
  }

  const isOwner = user?.id === product.user_id
  const isAvailable = product.status === 'available'

  return (
    <main className="min-h-screen bg-[#FFF7FB] px-5 py-8">
      <div className="mx-auto max-w-6xl">

        {/* ปุ่มกลับ */}
        <button
          type="button"
          onClick={onBack}
          className="mb-7 flex items-center gap-2 text-sm font-medium text-[#C75B8C] transition hover:text-[#812B53]"
        >
          <ArrowLeft size={19} />
          กลับไปหน้าสินค้า
        </button>

        {/* หัวข้อ */}
        <div className="mb-7">
          <p className="text-xs font-medium tracking-[0.2em] text-[#D9468C]">
            SECOND CHANCE MARKETPLACE
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#812B53] md:text-3xl">
            รายละเอียดสินค้า
          </h1>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">

          {/* รูปภาพสินค้า */}
          <section>
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#F3C9DC] bg-[#FCEAF2]">

              {loadingImages ? (
                <div className="flex h-full flex-col items-center justify-center text-[#C75B8C]">
                  <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#F3C9DC] border-t-[#D9468C]" />
                  <p className="mt-3 text-sm">กำลังโหลดรูปภาพ...</p>
                </div>
              ) : images.length > 0 ? (
                <>
                  <img
                    src={images[activeImage]}
                    alt={product.title}
                    className="h-full w-full object-contain"
                  />

                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={previousImage}
                        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#812B53] shadow transition hover:bg-white"
                        aria-label="รูปก่อนหน้า"
                      >
                        <ChevronLeft size={22} />
                      </button>

                      <button
                        type="button"
                        onClick={nextImage}
                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#812B53] shadow transition hover:bg-white"
                        aria-label="รูปถัดไป"
                      >
                        <ChevronRight size={22} />
                      </button>

                      <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white">
                        {activeImage + 1} / {images.length}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-[#C75B8C]">
                  <ImageIcon size={60} strokeWidth={1.2} />
                  <p className="mt-3 text-sm">ไม่มีรูปภาพสินค้า</p>
                </div>
              )}
            </div>

            {/* รูปย่อ */}
            {images.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {images.map((image, index) => (
                  <button
                    type="button"
                    key={`${image}-${index}`}
                    onClick={() => setActiveImage(index)}
                    className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition ${
                      activeImage === index
                        ? 'border-[#D9468C]'
                        : 'border-[#F3C9DC] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`รูปสินค้า ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* ข้อมูลสินค้า */}
          <section className="rounded-3xl border border-[#F3C9DC] bg-white p-6 shadow-sm md:p-8">

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FCEAF2] px-3 py-1.5 text-xs text-[#C75B8C]">
                {product.category}
              </span>

              <span className="rounded-full bg-[#FFF0F5] px-3 py-1.5 text-xs text-[#D9468C]">
                {conditionLabel[product.item_condition] || 'มือสอง'}
              </span>

              {!isAvailable && (
                <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-500">
                  {product.status === 'sold' ? 'ขายแล้ว' : 'มีผู้จองแล้ว'}
                </span>
              )}
            </div>

            <h2 className="mt-5 text-2xl font-bold leading-relaxed text-[#812B53] md:text-3xl">
              {product.title}
            </h2>

            <p className="mt-5 text-3xl font-bold text-[#D9468C]">
              ฿{formatPrice(product.price)}
            </p>

            <div className="my-7 border-t border-[#F3C9DC]" />

            {/* รายละเอียด */}
            <div>
              <h3 className="font-semibold text-[#812B53]">
                รายละเอียดสินค้า
              </h3>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                {product.description?.trim() || 'ไม่มีรายละเอียดสินค้า'}
              </p>
            </div>

            <div className="my-7 border-t border-[#F3C9DC]" />

            {/* ข้อมูลผู้ขาย */}
            <div>
              <h3 className="mb-4 font-semibold text-[#812B53]">
                ข้อมูลผู้ขาย
              </h3>

              <div className="flex items-center gap-3 rounded-2xl bg-[#FFF7FB] p-4">

                {seller?.avatar_url ? (
                  <img
                    src={seller.avatar_url}
                    alt="รูปโปรไฟล์ผู้ขาย"
                    className="h-14 w-14 shrink-0 rounded-full border-2 border-[#F3C9DC] object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FCEAF2] text-[#D9468C]">
                    <UserRound size={26} />
                  </div>
                )}

                <div className="min-w-0">
                  <p className="text-xs text-gray-500">
                    {isOwner ? 'ผู้ขาย (คุณ)' : 'ผู้ขาย'}
                  </p>

                  <p className="mt-1 truncate text-base font-semibold text-[#812B53]">
                    {seller?.display_name || 'สมาชิก SECOND CHANCE'}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    สมาชิก SECOND CHANCE
                  </p>
                </div>
              </div>
            </div>

            {/* ช่องทางติดต่อ */}
            {(product.phone?.trim() || product.contact_info?.trim()) && (
              <>
                <div className="my-7 border-t border-[#F3C9DC]" />

                <div>
                  <h3 className="mb-4 font-semibold text-[#812B53]">
                    ช่องทางการติดต่อ
                  </h3>

                  <div className="space-y-3">

                    {product.phone?.trim() && (
                      <div className="flex items-start gap-3 rounded-2xl bg-[#FFF7FB] p-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCEAF2] text-[#D9468C]">
                          <Phone size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500">
                            เบอร์โทรศัพท์
                          </p>

                          <a
                            href={`tel:${product.phone}`}
                            className="mt-1 inline-block break-all text-sm font-medium text-[#D9468C] transition hover:text-[#812B53] hover:underline"
                          >
                            {product.phone}
                          </a>
                        </div>
                      </div>
                    )}

                    {product.contact_info?.trim() && (
                      <div className="flex items-start gap-3 rounded-2xl bg-[#FFF7FB] p-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCEAF2] text-[#D9468C]">
                          <MessageCircle size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500">
                            ช่องทางติดต่อเพิ่มเติม
                          </p>

                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#812B53]">
                            {product.contact_info}
                          </p>
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              </>
            )}

            {/* วันที่ลงประกาศ */}
            <div className="mt-5 flex items-center gap-2 text-xs text-gray-500">
              <CalendarDays size={16} />
              ลงประกาศเมื่อ{' '}
              {product.created_at
                ? new Date(product.created_at).toLocaleDateString('th-TH', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })
                : '-'}
            </div>

            {/* ปุ่มเพิ่มลงตะกร้า */}
            {!isOwner && (
              <div className="mt-7">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!isAvailable || addingToCart}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-semibold shadow-sm transition ${
                    !isAvailable
                      ? 'cursor-not-allowed bg-gray-200 text-gray-500'
                      : addingToCart
                        ? 'cursor-wait bg-[#EFA5C5] text-white'
                        : 'bg-[#D9468C] text-white hover:bg-[#B92F70] active:scale-[0.98]'
                  }`}
                >
                  {addingToCart ? (
                    <>
                      <Loader2 size={21} className="animate-spin" />
                      กำลังเพิ่มสินค้า...
                    </>
                  ) : !isAvailable ? (
                    <>
                      <ShoppingCart size={21} />
                      {product.status === 'sold' ? 'สินค้าขายแล้ว' : 'สินค้าถูกจองแล้ว'}
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={21} />
                      เพิ่มลงตะกร้า
                    </>
                  )}
                </button>

                {/* ข้อความตอบกลับ */}
                {feedback && (
                  <div
                    className={`mt-4 flex items-start gap-2 rounded-xl p-3 text-sm leading-6 ${
                      feedback.type === 'success'
                        ? 'bg-green-50 text-green-700'
                        : 'bg-red-50 text-red-600'
                    }`}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                    ) : (
                      <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    )}

                    <p>{feedback.message}</p>
                  </div>
                )}

                <p className="mt-3 text-center text-xs text-[#C75B8C]">
                  ชำระเงินสดเมื่อได้รับสินค้า ไม่ต้องโอนเงินออนไลน์ 💗
                </p>
              </div>
            )}

            {isOwner && (
              <div className="mt-7 rounded-2xl bg-[#FFF0F5] p-4 text-center text-sm text-[#C75B8C]">
                นี่คือสินค้าของคุณ ไม่สามารถเพิ่มลงตะกร้าตัวเองได้
              </div>
            )}

            <div className="mt-7 rounded-2xl bg-[#FCEAF2] p-4 text-xs leading-6 text-[#C75B8C]">
              <Tag size={16} className="mb-2" />
              สินค้าชิ้นนี้เป็นส่วนหนึ่งของ SECOND CHANCE
              พื้นที่ส่งต่อสิ่งของมือสองสำหรับนักศึกษา
            </div>

          </section>
        </div>

        <div className="mt-8 text-center text-xs tracking-widest text-[#D9468C]">
          GIVE ITEMS A NEW LIFE
        </div>

      </div>
    </main>
  )
}

export default ProductDetail
