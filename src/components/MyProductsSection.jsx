
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Package,
  Pencil,
  Trash2,
  RefreshCw,
  Image as ImageIcon,
  CheckCircle,
  ShoppingBag,
  RotateCcw,
  Layers,
  X,
  AlertTriangle,
  Heart,
  Users,
  LoaderCircle,
  UserRound
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function MyProductsSection({
  user,
  onBack,
  onEdit,
  onProductClick,
  showToast
}) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [updatingStatusId, setUpdatingStatusId] = useState(null)
  const [activeTab, setActiveTab] = useState('all')
  const [pendingAction, setPendingAction] = useState(null)

  // ระบบรายชื่อผู้กดถูกใจ
  const [favoriteCounts, setFavoriteCounts] = useState({})
  const [selectedFavoriteProduct, setSelectedFavoriteProduct] = useState(null)
  const [favoriteUsers, setFavoriteUsers] = useState([])
  const [loadingFavorites, setLoadingFavorites] = useState(false)

  // แปลง URL รูปโปรไฟล์
  const getAvatarUrl = async (avatarPath) => {
    if (!avatarPath) return null

    if (avatarPath.startsWith('http')) {
      return avatarPath
    }

    const { data, error } = await supabase.storage
      .from('avatars')
      .createSignedUrl(avatarPath, 3600)

    if (error) {
      console.error('Avatar URL error:', error)
      return null
    }

    return data?.signedUrl || null
  }

  // โหลดจำนวนคนกดถูกใจสินค้า
  const fetchFavoriteCounts = async (productList) => {
    const results = await Promise.all(
      productList.map(async (product) => {
        const { data, error } = await supabase.rpc(
          'get_product_favorites',
          { target_product_id: product.id }
        )

        if (error) {
          console.error('Fetch favorite count error:', error)
          return [product.id, null]
        }

        return [product.id, data?.length || 0]
      })
    )

    setFavoriteCounts(Object.fromEntries(results))
  }

  // โหลดสินค้าของฉัน
  const fetchMyProducts = async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }

    setLoading(true)

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Fetch my products error:', error)
      showToast?.(
        'error',
        'โหลดสินค้าไม่สำเร็จ',
        'ไม่สามารถโหลดสินค้าของคุณได้ กรุณาลองอีกครั้ง'
      )
      setLoading(false)
      return
    }

    const productsWithImages = await Promise.all(
      (data || []).map(async (product) => {
        const paths = product.image_urls?.length
          ? product.image_urls
          : product.image_url
            ? [product.image_url]
            : []

        const imageResults = await Promise.all(
          paths.map(async (path) => {
            if (path.startsWith('http')) return path

            const { data: signedData, error: signedError } =
              await supabase.storage
                .from('product-images')
                .createSignedUrl(path, 3600)

            if (signedError) return null

            return signedData?.signedUrl || null
          })
        )

        return {
          ...product,
          displayImages: imageResults.filter(Boolean)
        }
      })
    )

    setProducts(productsWithImages)
    setLoading(false)

    // โหลดจำนวนคนกดถูกใจ
    await fetchFavoriteCounts(productsWithImages)
  }

  useEffect(() => {
    fetchMyProducts()
  }, [user?.id])

  // เปิดรายชื่อผู้กดถูกใจ
  const handleShowFavorites = async (product) => {
    setSelectedFavoriteProduct(product)
    setFavoriteUsers([])
    setLoadingFavorites(true)

    try {
      const { data, error } = await supabase.rpc(
        'get_product_favorites',
        { target_product_id: product.id }
      )

      if (error) throw error

      const usersWithAvatars = await Promise.all(
        (data || []).map(async (favorite) => ({
          ...favorite,
          display_name:
            favorite.display_name || 'สมาชิก SECOND CHANCE',
          display_avatar: await getAvatarUrl(favorite.avatar_url)
        }))
      )

      setFavoriteUsers(usersWithAvatars)

      // อัปเดตจำนวนให้ตรงกับข้อมูลล่าสุด
      setFavoriteCounts((previous) => ({
        ...previous,
        [product.id]: usersWithAvatars.length
      }))
    } catch (error) {
      console.error('Load favorite users error:', error)

      showToast?.(
        'error',
        'โหลดรายชื่อไม่สำเร็จ',
        error.message || 'กรุณาลองอีกครั้ง'
      )

      setSelectedFavoriteProduct(null)
    } finally {
      setLoadingFavorites(false)
    }
  }

  // ปิดหน้าต่างรายชื่อ
  const closeFavorites = () => {
    if (loadingFavorites) return
    setSelectedFavoriteProduct(null)
    setFavoriteUsers([])
  }

  // เปิดหน้าต่างยืนยันเปลี่ยนสถานะ
  const handleChangeStatus = (product) => {
    if (!user?.id || product.user_id !== user.id) {
      showToast?.(
        'error',
        'ไม่สามารถดำเนินการได้',
        'คุณไม่มีสิทธิ์เปลี่ยนสถานะสินค้านี้'
      )
      return
    }

    if (updatingStatusId || deletingId) return

    setPendingAction({
      type: 'status',
      product
    })
  }

  // เปิดหน้าต่างยืนยันลบสินค้า
  const handleDelete = (product) => {
    if (!user?.id || product.user_id !== user.id) {
      showToast?.(
        'error',
        'ไม่สามารถดำเนินการได้',
        'คุณไม่มีสิทธิ์ลบสินค้านี้'
      )
      return
    }

    if (deletingId || updatingStatusId) return

    setPendingAction({
      type: 'delete',
      product
    })
  }

  // ยืนยันดำเนินการตามที่เลือก
  const confirmAction = async () => {
    if (!pendingAction) return

    const { type, product } = pendingAction

    if (!user?.id || product.user_id !== user.id) {
      setPendingAction(null)
      showToast?.(
        'error',
        'ไม่สามารถดำเนินการได้',
        'คุณไม่มีสิทธิ์จัดการสินค้านี้'
      )
      return
    }

    setPendingAction(null)

    if (type === 'status') {
      await executeChangeStatus(product)
    } else if (type === 'delete') {
      await executeDelete(product)
    }
  }

  // ดำเนินการเปลี่ยนสถานะสินค้า
  const executeChangeStatus = async (product) => {
    if (updatingStatusId || deletingId) return

    const isSold = product.status === 'sold'
    const newStatus = isSold ? 'available' : 'sold'

    setUpdatingStatusId(product.id)

    try {
      const { data, error } = await supabase
        .from('products')
        .update({ status: newStatus })
        .eq('id', product.id)
        .eq('user_id', user.id)
        .eq('status', product.status)
        .select('id, status')
        .single()

      if (error) throw error

      if (!data) {
        throw new Error('ไม่พบข้อมูลสินค้าที่ต้องการเปลี่ยนสถานะ')
      }

      setProducts((previous) =>
        previous.map((item) =>
          item.id === product.id
            ? { ...item, status: data.status }
            : item
        )
      )

      showToast?.(
        'success',
        newStatus === 'sold'
          ? 'ยืนยันการขายสำเร็จแล้ว 🎉'
          : 'นำสินค้ากลับมาขายสำเร็จแล้ว',
        newStatus === 'sold'
          ? 'สินค้าถูกนำออกจากหน้าสินค้าที่พร้อมขายแล้ว'
          : 'สินค้าของคุณกลับมาแสดงในหน้าสินค้าแล้ว'
      )
    } catch (err) {
      console.error('Change product status error:', err)
      showToast?.(
        'error',
        'เปลี่ยนสถานะไม่สำเร็จ',
        err.message || 'กรุณาลองอีกครั้ง'
      )
    } finally {
      setUpdatingStatusId(null)
    }
  }

  // ดำเนินการลบประกาศสินค้า
  const executeDelete = async (product) => {
    if (deletingId || updatingStatusId) return

    setDeletingId(product.id)

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id)
        .eq('user_id', user.id)

      if (error) throw error

      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      )

      setFavoriteCounts((previous) => {
        const next = { ...previous }
        delete next[product.id]
        return next
      })

      showToast?.(
        'success',
        'ลบประกาศสินค้าสำเร็จแล้ว',
        'ประกาศสินค้าของคุณถูกลบเรียบร้อยแล้ว'
      )
    } catch (err) {
      console.error('Delete product error:', err)
      showToast?.(
        'error',
        'ลบประกาศไม่สำเร็จ',
        err.message || 'กรุณาลองอีกครั้ง'
      )
    } finally {
      setDeletingId(null)
    }
  }

  // นับจำนวนสินค้าแต่ละสถานะ
  const totalCount = products.length

  const availableCount = products.filter(
    (product) => product.status === 'available'
  ).length

  const soldCount = products.filter(
    (product) => product.status === 'sold'
  ).length

  // กรองสินค้าตามแท็บ
  const filteredProducts = products.filter((product) => {
    if (activeTab === 'available') {
      return product.status === 'available'
    }

    if (activeTab === 'sold') {
      return product.status === 'sold'
    }

    return true
  })

  const tabs = [
    { id: 'all', label: 'ทั้งหมด', count: totalCount },
    { id: 'available', label: 'พร้อมขาย', count: availableCount },
    { id: 'sold', label: 'ขายแล้ว', count: soldCount }
  ]

  const isDeleteAction = pendingAction?.type === 'delete'
  const isSoldAction =
    pendingAction?.type === 'status' &&
    pendingAction.product?.status !== 'sold'

  return (
    <div className="min-h-screen bg-[#FFF7FB] text-[#812B53]">

      {/* Favorites Modal */}
      {selectedFavoriteProduct && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 py-6 backdrop-blur-sm"
          onClick={closeFavorites}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 bg-pink-50 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-pink-500">
                  <Heart size={23} fill="currentColor" />
                </div>

                <div>
                  <h2 className="font-bold text-[#812B53]">
                    คนที่ถูกใจสินค้านี้
                  </h2>
                  <p className="text-xs text-pink-500">
                    {selectedFavoriteProduct.title}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeFavorites}
                disabled={loadingFavorites}
                className="rounded-full p-2 text-pink-400 transition hover:bg-white disabled:opacity-50"
                aria-label="ปิดหน้าต่าง"
              >
                <X size={21} />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-5">
              {loadingFavorites ? (
                <div className="flex flex-col items-center justify-center py-12 text-pink-400">
                  <LoaderCircle size={32} className="animate-spin" />
                  <p className="mt-3 text-sm">
                    กำลังโหลดรายชื่อ...
                  </p>
                </div>
              ) : favoriteUsers.length === 0 ? (
                <div className="py-12 text-center">
                  <Heart
                    size={42}
                    className="mx-auto text-pink-200"
                  />
                  <p className="mt-3 font-semibold text-[#812B53]">
                    ยังไม่มีผู้ถูกใจ
                  </p>
                  <p className="mt-1 text-sm text-pink-400">
                    เมื่อมีสมาชิกกดหัวใจสินค้าของคุณ รายชื่อจะแสดงที่นี่
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="mb-3 text-sm text-pink-500">
                    มีสมาชิกถูกใจสินค้านี้ {favoriteUsers.length} คน
                  </p>

                  {favoriteUsers.map((favorite) => (
                    <div
                      key={favorite.user_id}
                      className="flex items-center gap-3 rounded-2xl border border-pink-100 p-3"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-pink-50">
                        {favorite.display_avatar ? (
                          <img
                            src={favorite.display_avatar}
                            alt={favorite.display_name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UserRound
                            size={23}
                            className="text-pink-300"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#812B53]">
                          {favorite.display_name}
                        </p>
                        <p className="mt-1 text-xs text-pink-400">
                          กดถูกใจเมื่อ{' '}
                          {favorite.favorited_at
                            ? new Date(
                                favorite.favorited_at
                              ).toLocaleString('th-TH', {
                                dateStyle: 'medium',
                                timeStyle: 'short'
                              })
                            : '-'}
                        </p>
                      </div>

                      <Heart
                        size={18}
                        fill="currentColor"
                        className="shrink-0 text-pink-400"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-pink-100 p-4">
              <button
                type="button"
                onClick={closeFavorites}
                disabled={loadingFavorites}
                className="w-full rounded-xl bg-[#812B53] py-3 text-sm font-semibold text-white transition hover:bg-[#DD287A] disabled:opacity-50"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {pendingAction && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-5 py-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">

            <div className="mb-5 flex items-center justify-between">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                isDeleteAction
                  ? 'bg-red-50 text-red-500'
                  : 'bg-pink-50 text-[#812B53]'
              }`}>
                {isDeleteAction ? (
                  <Trash2 size={23} />
                ) : isSoldAction ? (
                  <CheckCircle size={23} />
                ) : (
                  <RotateCcw size={23} />
                )}
              </div>

              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                aria-label="ปิดหน้าต่าง"
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="text-xl font-bold">
              {isDeleteAction
                ? 'ยืนยันการลบประกาศ?'
                : isSoldAction
                  ? 'ยืนยันการขายสินค้า?'
                  : 'นำสินค้ากลับมาขายอีกครั้ง?'}
            </h2>

            <p className="mt-3 break-words text-sm leading-6 text-[#C75B8C]">
              {isDeleteAction
                ? `คุณต้องการลบประกาศ "${pendingAction.product.title}" ใช่หรือไม่? การลบนี้ไม่สามารถย้อนกลับได้`
                : isSoldAction
                  ? `คุณยืนยันว่าขาย "${pendingAction.product.title}" สำเร็จแล้วใช่หรือไม่? สินค้าจะถูกนำออกจากหน้าสินค้าที่พร้อมขาย`
                  : `คุณต้องการนำ "${pendingAction.product.title}" กลับมาประกาศขายอีกครั้งใช่หรือไม่?`}
            </p>

            {isDeleteAction && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                <span>เมื่อลบแล้วจะไม่สามารถกู้คืนประกาศนี้ได้</span>
              </div>
            )}

            <div className="mt-7 flex gap-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="flex-1 rounded-xl border border-pink-100 py-3 text-sm font-medium text-pink-500 transition hover:bg-pink-50"
              >
                ยกเลิก
              </button>

              <button
                type="button"
                onClick={confirmAction}
                className={`flex-1 rounded-xl py-3 text-sm font-semibold text-white transition ${
                  isDeleteAction
                    ? 'bg-red-500 hover:bg-red-600'
                    : isSoldAction
                      ? 'bg-green-700 hover:bg-green-800'
                      : 'bg-[#812B53] hover:bg-[#DD287A]'
                }`}
              >
                {isDeleteAction
                  ? 'ยืนยันลบ'
                  : isSoldAction
                    ? 'ยืนยันขายสำเร็จ'
                    : 'นำกลับมาขาย'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-pink-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-[#C75B8C] hover:text-[#812B53]"
          >
            <ArrowLeft size={19} />
            กลับหน้าหลัก
          </button>

          <button
            onClick={fetchMyProducts}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-pink-100 px-4 py-2 text-sm hover:bg-pink-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            รีเฟรช
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10">

        {/* Title */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#812B53] text-white">
              <Package size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                สินค้าของฉัน
              </h1>
              <p className="mt-1 text-sm text-[#C75B8C]">
                จัดการประกาศสินค้าที่คุณลงขาย
              </p>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-pink-100 bg-white p-4">
            <div className="flex items-center gap-2 text-[#C75B8C]">
              <Layers size={17} />
              <span className="text-xs">ทั้งหมด</span>
            </div>
            <p className="mt-2 text-2xl font-bold">
              {totalCount}
            </p>
            <p className="text-xs text-gray-400">รายการ</p>
          </div>

          <div className="rounded-2xl border border-green-100 bg-white p-4">
            <div className="flex items-center gap-2 text-green-700">
              <ShoppingBag size={17} />
              <span className="text-xs">พร้อมขาย</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-green-700">
              {availableCount}
            </p>
            <p className="text-xs text-gray-400">รายการ</p>
          </div>

          <div className="rounded-2xl border border-pink-100 bg-white p-4">
            <div className="flex items-center gap-2 text-[#C75B8C]">
              <CheckCircle size={17} />
              <span className="text-xs">ขายแล้ว</span>
            </div>
            <p className="mt-2 text-2xl font-bold">
              {soldCount}
            </p>
            <p className="text-xs text-gray-400">รายการ</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-[#812B53] text-white'
                  : 'border border-pink-100 bg-white text-[#C75B8C] hover:bg-pink-50'
              }`}
            >
              {tab.label}
              <span className="ml-2 opacity-75">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Product List */}
        {loading ? (
          <div className="py-20 text-center text-[#C75B8C]">
            กำลังโหลดสินค้าของคุณ...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-pink-200 bg-white py-20 text-center">
            <Package size={48} className="mx-auto text-pink-300" />

            <h2 className="mt-4 text-lg font-semibold">
              {activeTab === 'sold'
                ? 'ยังไม่มีสินค้าที่ขายแล้ว'
                : activeTab === 'available'
                  ? 'ไม่มีสินค้าที่พร้อมขาย'
                  : 'ยังไม่มีประกาศสินค้า'}
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              {activeTab === 'sold'
                ? 'สินค้าที่คุณยืนยันขายสำเร็จจะแสดงที่นี่'
                : activeTab === 'available'
                  ? 'สินค้าที่พร้อมขายจะแสดงที่นี่'
                  : 'เมื่อคุณลงขายสินค้า รายการจะแสดงที่หน้านี้'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

            {filteredProducts.map((product) => {
              const isSold = product.status === 'sold'
              const isUpdating = updatingStatusId === product.id
              const isDeleting = deletingId === product.id
              const favoriteCount = favoriteCounts[product.id]

              return (
                <div
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm"
                >

                  {/* Product Image and Detail */}
                  <button
                    onClick={() => onProductClick?.(product)}
                    className="block w-full text-left"
                  >
                    <div className="relative flex aspect-[4/3] items-center justify-center bg-pink-50">

                      {product.displayImages?.[0] ? (
                        <img
                          src={product.displayImages[0]}
                          alt={product.title}
                          className={`h-full w-full object-cover ${
                            isSold ? 'opacity-60' : ''
                          }`}
                        />
                      ) : (
                        <ImageIcon
                          size={42}
                          className="text-pink-300"
                        />
                      )}

                      {isSold && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <span className="rounded-full bg-white px-5 py-2 text-sm font-bold text-green-700 shadow">
                            SOLD
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-4">
                      <p className="text-xs text-[#C75B8C]">
                        {product.category}
                      </p>

                      <h3 className="mt-2 truncate font-semibold">
                        {product.title}
                      </h3>

                      <p className="mt-2 text-lg font-bold text-[#812B53]">
                        ฿{Number(product.price).toLocaleString('th-TH')}
                      </p>

                      <p className={`mt-2 text-xs font-medium ${
                        isSold ? 'text-green-600' : 'text-[#C75B8C]'
                      }`}>
                        {isSold
                          ? '● ขายสำเร็จแล้ว'
                          : '● กำลังประกาศขาย'}
                      </p>
                    </div>
                  </button>

                  {/* Favorite Information */}
                  <div className="mx-3 mb-3 rounded-xl bg-pink-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#C75B8C]">
                        <Heart
                          size={17}
                          fill="currentColor"
                          className="text-pink-500"
                        />
                        <span>
                          {favoriteCount === undefined
                            ? 'กำลังโหลด...'
                            : favoriteCount === null
                              ? 'โหลดจำนวนไม่สำเร็จ'
                              : `ถูกใจ ${favoriteCount} คน`}
                        </span>
                      </div>

                      <Users size={17} className="text-pink-400" />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleShowFavorites(product)}
                      disabled={favoriteCount === undefined || favoriteCount === null}
                      className="mt-2 w-full rounded-lg border border-pink-200 bg-white py-2 text-xs font-semibold text-[#812B53] transition hover:bg-pink-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      ดูรายชื่อผู้ถูกใจ
                    </button>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2 border-t border-pink-100 p-3">

                    {!isSold && (
                      <button
                        onClick={() => onEdit?.(product)}
                        disabled={isUpdating || isDeleting}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-pink-100 py-2.5 text-sm text-[#812B53] hover:bg-pink-200 disabled:opacity-50"
                      >
                        <Pencil size={15} />
                        แก้ไขสินค้า
                      </button>
                    )}

                    <button
                      onClick={() => handleChangeStatus(product)}
                      disabled={isUpdating || isDeleting}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium text-white disabled:opacity-50 ${
                        isSold
                          ? 'bg-[#812B53] hover:bg-[#DD287A]'
                          : 'bg-green-700 hover:bg-green-800'
                      }`}
                    >
                      {isUpdating ? (
                        <>
                          <RefreshCw size={16} className="animate-spin" />
                          กำลังบันทึก...
                        </>
                      ) : isSold ? (
                        <>
                          <RotateCcw size={16} />
                          นำกลับมาขาย
                        </>
                      ) : (
                        <>
                          <CheckCircle size={16} />
                          ยืนยันขายสำเร็จ
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleDelete(product)}
                      disabled={isDeleting || isUpdating}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 py-2.5 text-sm text-red-500 hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                      {isDeleting ? 'กำลังลบ...' : 'ลบประกาศ'}
                    </button>

                  </div>
                </div>
              )
            })}

          </div>
        )}
      </main>
    </div>
  )
}

export default MyProductsSection
