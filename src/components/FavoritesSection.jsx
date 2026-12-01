
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import FavoriteButton from './FavoriteButton'
import { Heart, ShoppingBag, ArrowLeft, RefreshCw } from 'lucide-react'

function FavoritesSection({ user, onBack, onProductClick, showToast }) {
  const [products, setProducts] = useState([])
  const [productImages, setProductImages] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchFavorites = async () => {
    if (!user?.id) return

    setLoading(true)
    setError('')

    try {
      // ดึงรหัสสินค้าที่ผู้ใช้กดถูกใจ
      const { data: favorites, error: favoriteError } = await supabase
        .from('favorites')
        .select('product_id')
        .eq('user_id', user.id)

      if (favoriteError) throw favoriteError

      const productIds = (favorites || []).map(
        (favorite) => favorite.product_id
      )

      if (productIds.length === 0) {
        setProducts([])
        setProductImages({})
        setLoading(false)
        return
      }

      // ดึงข้อมูลสินค้า
      const { data: productData, error: productError } = await supabase
        .from('products')
        .select('*')
        .in('id', productIds)
        .order('created_at', { ascending: false })

      if (productError) throw productError

      setProducts(productData || [])

      // สร้าง URL สำหรับรูปภาพ
      const imageEntries = await Promise.all(
        (productData || []).map(async (product) => {
          const paths = product.image_urls?.length
            ? product.image_urls
            : product.image_url
              ? [product.image_url]
              : []

          if (paths.length === 0) return [product.id, '']

          const firstPath = paths[0]

          if (
            firstPath.startsWith('http://') ||
            firstPath.startsWith('https://')
          ) {
            return [product.id, firstPath]
          }

          const { data: signedData, error: signedError } =
            await supabase.storage
              .from('product-images')
              .createSignedUrl(firstPath, 3600)

          if (signedError) {
            console.error('Image URL error:', signedError)
            return [product.id, '']
          }

          return [product.id, signedData.signedUrl]
        })
      )

      setProductImages(Object.fromEntries(imageEntries))
    } catch (err) {
      console.error('Fetch favorites error:', err)
      setError('ไม่สามารถโหลดรายการโปรดได้ กรุณาลองอีกครั้ง')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFavorites()
  }, [user?.id])

  const formatPrice = (price) =>
    Number(price).toLocaleString('th-TH', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    })

  const conditionLabel = {
    new: 'มือหนึ่ง',
    like_new: 'เหมือนใหม่',
    good: 'สภาพดี',
    fair: 'พอใช้'
  }

  return (
    <section className="mx-auto min-h-[60vh] max-w-7xl px-5 py-10">

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="rounded-xl border border-[#E9DFD2] p-3 transition hover:bg-[#E9DFD2]"
            aria-label="กลับหน้าหลัก"
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <p className="text-xs tracking-widest text-[#A18469]">
              YOUR WISHLIST
            </p>
            <h2 className="mt-1 text-2xl font-bold">
              สินค้าที่ถูกใจ
            </h2>
          </div>
        </div>

        <button
          onClick={fetchFavorites}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-[#E9DFD2] px-4 py-2.5 text-sm text-brown transition hover:bg-[#E9DFD2] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          รีเฟรช
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E9DFD2] border-t-brown" />
          <p className="mt-4 text-sm text-gray-500">
            กำลังโหลดรายการโปรด...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-white p-10 text-center">
          <p className="text-red-500">{error}</p>
          <button
            onClick={fetchFavorites}
            className="mt-4 rounded-xl bg-brown px-5 py-2 text-white"
          >
            ลองอีกครั้ง
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#C4A484] bg-white px-5 py-16 text-center">
          <Heart
            size={55}
            className="mx-auto text-[#C4A484]"
            strokeWidth={1.3}
          />

          <h3 className="mt-5 text-xl font-semibold">
            ยังไม่มีสินค้าที่ถูกใจ
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            กดหัวใจสินค้าที่สนใจ แล้วกลับมาดูได้ที่หน้านี้
          </p>

          <button
            onClick={onBack}
            className="mt-6 rounded-xl bg-[#49392E] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#6B5543]"
          >
            เลือกชมสินค้า
          </button>
        </div>
      ) : (
        <>
          <p className="mb-5 text-sm text-gray-500">
            สินค้าที่คุณบันทึกไว้ {products.length} รายการ
          </p>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {products.map((product) => (
              <div
                key={product.id}
                className="group relative overflow-hidden rounded-2xl border border-[#E9DFD2] bg-white transition hover:-translate-y-1 hover:shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => onProductClick?.(product)}
                  className="block w-full text-left"
                >
                  <div className="relative aspect-square overflow-hidden bg-[#F0E9E0]">
                    {productImages[product.id] ? (
                      <img
                        src={productImages[product.id]}
                        alt={product.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-[#B49A80]">
                        <ShoppingBag size={45} strokeWidth={1.2} />
                        <span className="mt-2 text-xs">
                          ไม่มีรูปภาพ
                        </span>
                      </div>
                    )}

                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-medium text-brown">
                      {conditionLabel[product.item_condition] || 'มือสอง'}
                    </span>
                  </div>

                  <div className="p-3">
                    <p className="mb-2 text-xs text-[#A18469]">
                      {product.category}
                    </p>

                    <h3 className="line-clamp-2 min-h-12 text-sm font-medium">
                      {product.title}
                    </h3>

                    <p className="mt-3 text-lg font-bold text-brown">
                      ฿{formatPrice(product.price)}
                    </p>

                    <p className="mt-3 text-center text-xs font-medium text-[#A18469]">
                      ดูรายละเอียดสินค้า →
                    </p>
                  </div>
                </button>

                <div className="absolute right-3 top-3 z-10">
                  <FavoriteButton
  product={product}
  user={user}
  onToggle={fetchFavorites}
  showToast={showToast}
/>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default FavoritesSection
