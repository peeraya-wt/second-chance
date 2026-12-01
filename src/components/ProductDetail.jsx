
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
  MessageCircle
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function ProductDetail({ product, user, onBack }) {
  const [images, setImages] = useState([])
  const [activeImage, setActiveImage] = useState(0)
  const [loadingImages, setLoadingImages] = useState(true)
  const [seller, setSeller] = useState(null)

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

  return (
    <main className="min-h-screen bg-[#FAF8F4] px-5 py-8">
      <div className="mx-auto max-w-6xl">

        {/* ปุ่มกลับ */}
        <button
          type="button"
          onClick={onBack}
          className="mb-7 flex items-center gap-2 text-sm font-medium text-[#8B6F55] transition hover:text-[#49392E]"
        >
          <ArrowLeft size={19} />
          กลับไปหน้าสินค้า
        </button>

        {/* หัวข้อ */}
        <div className="mb-7">
          <p className="text-xs font-medium tracking-[0.2em] text-[#A18469]">
            SECOND CHANCE MARKETPLACE
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#49392E] md:text-3xl">
            รายละเอียดสินค้า
          </h1>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">

          {/* รูปภาพสินค้า */}
          <section>
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#E9DFD2] bg-[#F0E9E0]">

              {loadingImages ? (
                <div className="flex h-full flex-col items-center justify-center text-[#A18469]">
                  <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#E9DFD2] border-t-[#8B6F55]" />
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
                        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#49392E] shadow transition hover:bg-white"
                        aria-label="รูปก่อนหน้า"
                      >
                        <ChevronLeft size={22} />
                      </button>

                      <button
                        type="button"
                        onClick={nextImage}
                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#49392E] shadow transition hover:bg-white"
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
                <div className="flex h-full flex-col items-center justify-center text-[#B49A80]">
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
                        ? 'border-[#8B6F55]'
                        : 'border-[#E9DFD2] opacity-70 hover:opacity-100'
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
          <section className="rounded-3xl border border-[#E9DFD2] bg-white p-6 md:p-8">

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F0E9E0] px-3 py-1.5 text-xs text-[#8B6F55]">
                {product.category}
              </span>

              <span className="rounded-full bg-[#EAF1E8] px-3 py-1.5 text-xs text-[#55734F]">
                {conditionLabel[product.item_condition] || 'มือสอง'}
              </span>
            </div>

            <h2 className="mt-5 text-2xl font-bold leading-relaxed text-[#49392E] md:text-3xl">
              {product.title}
            </h2>

            <p className="mt-5 text-3xl font-bold text-[#8B6F55]">
              ฿{formatPrice(product.price)}
            </p>

            <div className="my-7 border-t border-[#E9DFD2]" />

            {/* รายละเอียด */}
            <div>
              <h3 className="font-semibold text-[#49392E]">
                รายละเอียดสินค้า
              </h3>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                {product.description?.trim() || 'ไม่มีรายละเอียดสินค้า'}
              </p>
            </div>

            <div className="my-7 border-t border-[#E9DFD2]" />

            {/* ข้อมูลผู้ขาย */}
            <div>
              <h3 className="mb-4 font-semibold text-[#49392E]">
                ข้อมูลผู้ขาย
              </h3>

              <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F4] p-4">

                {seller?.avatar_url ? (
                  <img
                    src={seller.avatar_url}
                    alt="รูปโปรไฟล์ผู้ขาย"
                    className="h-14 w-14 shrink-0 rounded-full border-2 border-[#E9DFD2] object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E9DFD2] text-[#8B6F55]">
                    <UserRound size={26} />
                  </div>
                )}

                <div className="min-w-0">
                  <p className="text-xs text-gray-500">
                    {isOwner ? 'ผู้ขาย (คุณ)' : 'ผู้ขาย'}
                  </p>

                  <p className="mt-1 truncate text-base font-semibold text-[#49392E]">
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
                <div className="my-7 border-t border-[#E9DFD2]" />

                <div>
                  <h3 className="mb-4 font-semibold text-[#49392E]">
                    ช่องทางการติดต่อ
                  </h3>

                  <div className="space-y-3">

                    {product.phone?.trim() && (
                      <div className="flex items-start gap-3 rounded-2xl bg-[#FAF8F4] p-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E9DFD2] text-[#8B6F55]">
                          <Phone size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500">
                            เบอร์โทรศัพท์
                          </p>

                          <a
                            href={`tel:${product.phone}`}
                            className="mt-1 inline-block break-all text-sm font-medium text-[#8B6F55] transition hover:text-[#49392E] hover:underline"
                          >
                            {product.phone}
                          </a>
                        </div>
                      </div>
                    )}

                    {product.contact_info?.trim() && (
                      <div className="flex items-start gap-3 rounded-2xl bg-[#FAF8F4] p-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E9DFD2] text-[#8B6F55]">
                          <MessageCircle size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500">
                            ช่องทางติดต่อเพิ่มเติม
                          </p>

                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#49392E]">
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

            <div className="mt-7 rounded-2xl bg-[#F7F1EA] p-4 text-xs leading-6 text-[#8B6F55]">
              <Tag size={16} className="mb-2" />
              สินค้าชิ้นนี้เป็นส่วนหนึ่งของ SECOND CHANCE
              พื้นที่ส่งต่อสิ่งของมือสองสำหรับนักศึกษา
            </div>

          </section>
        </div>

        <div className="mt-8 text-center text-xs tracking-widest text-[#A18469]">
          GIVE ITEMS A NEW LIFE
        </div>

      </div>
    </main>
  )
}

export default ProductDetail
