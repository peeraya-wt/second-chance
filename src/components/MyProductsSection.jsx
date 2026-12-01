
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
  AlertTriangle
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
  }

  useEffect(() => {
    fetchMyProducts()
  }, [user?.id])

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
    <div className="min-h-screen bg-[#FAF8F4] text-[#49392E]">

      {/* Custom Confirmation Modal */}
      {pendingAction && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-5 py-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">

            <div className="mb-5 flex items-center justify-between">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                isDeleteAction
                  ? 'bg-red-50 text-red-500'
                  : 'bg-[#F2ECE5] text-[#8B6F55]'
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

            <p className="mt-3 break-words text-sm leading-6 text-[#8B6F55]">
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
                className="flex-1 rounded-xl border border-[#E9DFD2] py-3 text-sm font-medium text-[#8B6F55] transition hover:bg-[#FAF8F4]"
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
                      : 'bg-[#8B6F55] hover:bg-[#72583F]'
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
      <header className="border-b border-[#E9DFD2] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-[#8B6F55] hover:text-[#49392E]"
          >
            <ArrowLeft size={19} />
            กลับหน้าหลัก
          </button>

          <button
            onClick={fetchMyProducts}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#E9DFD2] px-4 py-2 text-sm hover:bg-[#FAF8F4] disabled:opacity-50"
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#49392E] text-white">
              <Package size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                สินค้าของฉัน
              </h1>
              <p className="mt-1 text-sm text-[#A18469]">
                จัดการประกาศสินค้าที่คุณลงขาย
              </p>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#E9DFD2] bg-white p-4">
            <div className="flex items-center gap-2 text-[#8B6F55]">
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

          <div className="rounded-2xl border border-[#E9DFD2] bg-white p-4">
            <div className="flex items-center gap-2 text-[#8B6F55]">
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
                  ? 'bg-[#49392E] text-white'
                  : 'border border-[#E9DFD2] bg-white text-[#8B6F55] hover:bg-[#F2ECE5]'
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
          <div className="py-20 text-center text-[#8B6F55]">
            กำลังโหลดสินค้าของคุณ...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D8C8B8] bg-white py-20 text-center">
            <Package size={48} className="mx-auto text-[#C4A484]" />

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

              return (
                <div
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-[#E9DFD2] bg-white shadow-sm"
                >

                  {/* Product Image and Detail */}
                  <button
                    onClick={() => onProductClick?.(product)}
                    className="block w-full text-left"
                  >
                    <div className="relative flex aspect-[4/3] items-center justify-center bg-[#F2ECE5]">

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
                          className="text-[#C4A484]"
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
                      <p className="text-xs text-[#A18469]">
                        {product.category}
                      </p>

                      <h3 className="mt-2 truncate font-semibold">
                        {product.title}
                      </h3>

                      <p className="mt-2 text-lg font-bold text-[#8B6F55]">
                        ฿{Number(product.price).toLocaleString('th-TH')}
                      </p>

                      <p className={`mt-2 text-xs font-medium ${
                        isSold ? 'text-green-600' : 'text-[#A18469]'
                      }`}>
                        {isSold
                          ? '● ขายสำเร็จแล้ว'
                          : '● กำลังประกาศขาย'}
                      </p>
                    </div>
                  </button>

                  {/* Action Buttons */}
                  <div className="space-y-2 border-t border-[#F0E9E1] p-3">

                    {!isSold && (
                      <button
                        onClick={() => onEdit?.(product)}
                        disabled={isUpdating || isDeleting}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E9DFD2] py-2.5 text-sm text-[#49392E] hover:bg-[#DCCDBD] disabled:opacity-50"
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
                          ? 'bg-[#8B6F55] hover:bg-[#72583F]'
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
