
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import FavoriteButton from './FavoriteButton'
import {
  ShoppingBag,
  RefreshCw,
  Trash2,
  Pencil,
  UserRound,
  X,
  AlertTriangle
} from 'lucide-react'

function ProductSection({
  search,
  refreshKey = 0,
  user,
  onEdit,
  onProductClick,
  showToast
}) {
  const [products, setProducts] = useState([])
  const [productImages, setProductImages] = useState({})
  const [sellerProfiles, setSellerProfiles] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState(null)

  async function fetchProducts() {
    setLoading(true)
    setError('')

    try {
      const { data, error: fetchError } = await supabase
        .from('products')
        .select('*')
        .eq('status', 'available')
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      const productList = data || []
      setProducts(productList)

      // โหลดข้อมูลโปรไฟล์ผู้ขาย
      const sellerIds = [
        ...new Set(productList.map((product) => product.user_id))
      ]

      if (sellerIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from('seller_public_profiles')
          .select('user_id, display_name, avatar_url')
          .in('user_id', sellerIds)

        if (profileError) {
          console.error('Seller profile error:', profileError)
        } else {
          const profileMap = Object.fromEntries(
            (profiles || []).map((profile) => [
              profile.user_id,
              profile
            ])
          )

          setSellerProfiles(profileMap)
        }
      } else {
        setSellerProfiles({})
      }

      // โหลดรูปสินค้า
      const imageEntries = await Promise.all(
        productList.map(async (product) => {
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
      console.error('Fetch products error:', err)
      setError('ไม่สามารถโหลดสินค้าได้ กรุณาลองใหม่อีกครั้ง')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [refreshKey])

  // เปิดหน้าต่างยืนยันการลบ
  const handleDelete = (product) => {
    if (!user?.id || product.user_id !== user.id) {
      showToast?.(
        'error',
        'ไม่สามารถลบสินค้าได้',
        'คุณไม่มีสิทธิ์ลบสินค้านี้'
      )
      return
    }

    setPendingDeleteProduct(product)
  }

  // ยืนยันการลบสินค้า
  const confirmDelete = async () => {
    const product = pendingDeleteProduct

    if (!product || deletingId) return

    setDeletingId(product.id)

    try {
      const { error: deleteError } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id)
        .eq('user_id', user.id)

      if (deleteError) throw deleteError

      const imagePaths = product.image_urls?.length
        ? product.image_urls
        : product.image_url
          ? [product.image_url]
          : []

      const storagePaths = imagePaths.filter(
        (path) =>
          path &&
          !path.startsWith('http://') &&
          !path.startsWith('https://')
      )

      let imageCleanupFailed = false

      if (storagePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from('product-images')
          .remove(storagePaths)

        if (storageError) {
          console.error('Image deletion error:', storageError)
          imageCleanupFailed = true
        }
      }

      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      )

      setProductImages((previous) => {
        const updated = { ...previous }
        delete updated[product.id]
        return updated
      })

      setPendingDeleteProduct(null)

      if (imageCleanupFailed) {
        showToast?.(
          'warning',
          'ลบสินค้าสำเร็จแล้ว',
          'แต่ไม่สามารถลบรูปภาพบางส่วนได้'
        )
      } else {
        showToast?.(
          'success',
          'ลบสินค้าสำเร็จแล้ว!',
          'สินค้าถูกนำออกจากรายการเรียบร้อยแล้ว'
        )
      }
    } catch (err) {
      console.error('Delete product error:', err)

      showToast?.(
        'error',
        'ไม่สามารถลบสินค้าได้',
        err.message || 'กรุณาลองอีกครั้ง'
      )
    } finally {
      setDeletingId(null)
    }
  }

  const filteredProducts = products.filter((product) => {
    const keyword = search?.toLowerCase().trim()

    if (!keyword) return true

    return (
      product.title?.toLowerCase().includes(keyword) ||
      product.category?.toLowerCase().includes(keyword) ||
      product.description?.toLowerCase().includes(keyword)
    )
  })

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
    <section id="products" className="mx-auto max-w-7xl px-5 py-8">

      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium tracking-widest text-brown">
            SECOND HAND PRODUCTS
          </p>

          <h2 className="mt-2 text-2xl font-bold md:text-3xl">
            สินค้ามือสองล่าสุด
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            ค้นพบสินค้าดี ๆ จากเพื่อนนักศึกษา
          </p>
        </div>

        <button
          onClick={fetchProducts}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-[#E9DFD2] px-4 py-2 text-sm text-brown hover:bg-[#E9DFD2] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          <span className="hidden sm:inline">รีเฟรช</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E9DFD2] border-t-brown" />
          <p className="mt-4 text-sm text-gray-500">
            กำลังโหลดสินค้า...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-white p-10 text-center">
          <p className="text-red-500">{error}</p>

          <button
            onClick={fetchProducts}
            className="mt-4 rounded-xl bg-brown px-5 py-2 text-white"
          >
            ลองอีกครั้ง
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#C4A484] bg-white px-5 py-16 text-center">
          <ShoppingBag
            size={55}
            className="mx-auto text-[#C4A484]"
            strokeWidth={1.3}
          />

          <h3 className="mt-5 text-xl font-semibold">
            {search ? 'ไม่พบสินค้าที่ค้นหา' : 'ยังไม่มีสินค้าในขณะนี้'}
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            {search
              ? 'ลองค้นหาด้วยคำอื่นดูนะ'
              : 'มาเป็นคนแรกในการส่งต่อสินค้าดี ๆ กันเถอะ'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">

          {filteredProducts.map((product) => {
            const seller = sellerProfiles[product.user_id]

            return (
              <div
                key={product.id}
                className="group relative overflow-hidden rounded-2xl border border-[#E9DFD2] bg-white transition hover:-translate-y-1 hover:shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => onProductClick?.(product)}
                  className="block w-full cursor-pointer text-left"
                  aria-label={`ดูรายละเอียด ${product.title}`}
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
                        <ShoppingBag size={48} strokeWidth={1.2} />
                        <span className="mt-2 text-xs">
                          ไม่มีรูปภาพ
                        </span>
                      </div>
                    )}

                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-medium text-brown">
                      {conditionLabel[product.item_condition] || 'มือสอง'}
                    </span>

                    {product.image_urls?.length > 1 && (
                      <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2 py-1 text-xs text-white">
                        {product.image_urls.length} รูป
                      </span>
                    )}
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

                    <p className="mt-1 text-[10px] text-gray-400">
                      ลงประกาศเมื่อ{' '}
                      {product.created_at
                        ? new Date(product.created_at).toLocaleDateString('th-TH')
                        : '-'}
                    </p>
                  </div>
                </button>

                {/* ข้อมูลผู้ขาย */}
                <div className="mx-3 mb-3 flex items-center gap-2 border-t border-[#F0E9E0] pt-3">
                  {seller?.avatar_url ? (
                    <img
                      src={seller.avatar_url}
                      alt="รูปผู้ขาย"
                      className="h-9 w-9 shrink-0 rounded-full border border-[#E9DFD2] object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F0E9E0] text-[#A18469]">
                      <UserRound size={18} />
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-[10px] text-gray-400">
                      ผู้ขาย
                    </p>
                    <p className="truncate text-xs font-medium text-brown">
                      {seller?.display_name || 'ผู้ขาย'}
                    </p>
                  </div>
                </div>

                <div className="absolute right-3 top-3 z-10">
                  <FavoriteButton
  product={product}
  user={user}
  showToast={showToast}
/>
                </div>

                {product.user_id === user?.id && (
                  <div className="px-3 pb-3">
                    <div className="flex flex-col gap-2">

                      <button
                        onClick={() => onEdit?.(product)}
                        disabled={deletingId === product.id}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C4A484] py-2 text-xs font-medium text-brown transition hover:bg-[#F7F1EA] disabled:opacity-50"
                      >
                        <Pencil size={14} />
                        แก้ไขสินค้า
                      </button>

                      <button
                        onClick={() => handleDelete(product)}
                        disabled={deletingId === product.id}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 py-2 text-xs font-medium text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingId === product.id ? (
                          <>
                            <RefreshCw size={14} className="animate-spin" />
                            กำลังลบ...
                          </>
                        ) : (
                          <>
                            <Trash2 size={14} />
                            ลบสินค้านี้
                          </>
                        )}
                      </button>

                    </div>
                  </div>
                )}
              </div>
            )
          })}

        </div>
      )}

      {/* หน้าต่างยืนยันการลบ */}
      {pendingDeleteProduct && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
              <AlertTriangle size={28} />
            </div>

            <h3 className="mt-4 text-center text-xl font-bold text-[#49392E]">
              ยืนยันการลบสินค้า
            </h3>

            <p className="mt-3 text-center text-sm leading-relaxed text-gray-500">
              ต้องการลบสินค้า
              <span className="font-semibold text-[#49392E]">
                {' '}"{pendingDeleteProduct.title}"
              </span>
              ใช่หรือไม่?
            </p>

            <p className="mt-2 text-center text-xs text-red-500">
              การลบนี้ไม่สามารถย้อนกลับได้
            </p>

            <div className="mt-7 flex gap-3">
              <button
                type="button"
                onClick={() => setPendingDeleteProduct(null)}
                disabled={deletingId !== null}
                className="flex-1 rounded-xl border border-[#E9DFD2] px-4 py-3 text-sm font-medium text-[#8B6F55] transition hover:bg-[#F7F1EA] disabled:opacity-50"
              >
                ยกเลิก
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                disabled={deletingId !== null}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-red-600 disabled:opacity-50"
              >
                {deletingId !== null ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    กำลังลบ...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    ยืนยันลบ
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPendingDeleteProduct(null)}
              disabled={deletingId !== null}
              className="absolute right-5 top-5 hidden text-gray-400 hover:text-gray-600"
              aria-label="ปิด"
            >
              <X size={20} />
            </button>

          </div>
        </div>
      )}

    </section>
  )
}

export default ProductSection
