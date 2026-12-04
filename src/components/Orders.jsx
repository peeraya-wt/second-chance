
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Package,
  ShoppingBag,
  Store,
  CalendarDays,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  RefreshCw,
  HandCoins,
  Send,
  LoaderCircle,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Orders({ user, onBack, showToast }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [appointmentForms, setAppointmentForms] = useState({})

  const today = new Date().toLocaleDateString('en-CA')

  const notify = (type, title, message = '') => {
    if (showToast) {
      showToast(type, title, message)
    } else {
      window.alert(`${title}\n${message}`)
    }
  }

  const loadOrders = async () => {
    if (!user?.id) return

    setLoading(true)

    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          id,
          product_id,
          seller_id,
          price,
          title,
          status
        ),
        order_appointments (
          id,
          proposed_by,
          appointment_date,
          appointment_time,
          location,
          note,
          status,
          created_at
        )
      `)
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Load orders error:', error)
      notify('error', 'โหลดคำสั่งซื้อไม่สำเร็จ', error.message)
      setOrders([])
    } else {
      setOrders(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadOrders()
  }, [user?.id])

  const runAction = async (action, successMessage) => {
    if (processing) return

    setProcessing(true)

    try {
      const { error } = await action()

      if (error) throw error

      notify('success', successMessage)
      await loadOrders()
    } catch (error) {
      console.error('Order action error:', error)
      notify('error', 'ดำเนินการไม่สำเร็จ', error.message || 'กรุณาลองใหม่')
    } finally {
      setProcessing(false)
    }
  }

  const respondToOrder = (orderId, decision) => {
  runAction(
    () => supabase.rpc('respond_to_order', {
      target_order_id: orderId,
      seller_decision: decision,
    }),
    decision === 'accepted'
      ? 'ยอมรับคำสั่งซื้อแล้ว'
      : 'ปฏิเสธคำสั่งซื้อแล้ว'
  )
}
  const cancelOrder = (orderId) => {
    if (!window.confirm('ต้องการยกเลิกคำสั่งซื้อนี้ใช่ไหม?')) return

    runAction(
      () => supabase.rpc('cancel_order', {
        target_order_id: orderId,
      }),
      'ยกเลิกคำสั่งซื้อแล้ว'
    )
  }

  const confirmCash = (orderId) => {
  runAction(
    () => supabase.rpc('confirm_cash_received', {
      target_order_id: orderId,
    }),
    'ยืนยันการรับเงินเรียบร้อยแล้ว'
  )
}

  const updateAppointmentForm = (orderId, field, value) => {
    setAppointmentForms((previous) => ({
      ...previous,
      [orderId]: {
        ...previous[orderId],
        [field]: value,
      },
    }))
  }

  const proposeAppointment = (orderId) => {
    const form = appointmentForms[orderId] || {}

    if (!form.date || !form.time || !form.location?.trim()) {
      notify('error', 'กรอกข้อมูลไม่ครบ', 'กรุณาระบุวัน เวลา และสถานที่นัดรับ')
      return
    }

    if (form.date < today) {
      notify('error', 'วันที่ไม่ถูกต้อง', 'ไม่สามารถเลือกวันย้อนหลังได้')
      return
    }

    runAction(
      () => supabase.rpc('propose_order_appointment', {
        target_order_id: orderId,
        proposed_date: form.date,
        proposed_time: form.time,
        proposed_location: form.location.trim(),
        proposed_note: form.note?.trim() || null,
      }),
      'ส่งข้อเสนอนัดหมายแล้ว'
    )

    setAppointmentForms((previous) => ({
      ...previous,
      [orderId]: {},
    }))
  }

  const respondToAppointment = (appointmentId, decision) => {
  runAction(
    () => supabase.rpc('respond_to_appointment', {
      target_appointment_id: appointmentId,
      decision,
    }),
    decision === 'confirmed'
      ? 'ยืนยันนัดหมายแล้ว'
      : 'ปฏิเสธนัดหมายแล้ว'
  )
}
  const statusInfo = (status) => {
    const statuses = {
      pending: ['รอผู้ขายตอบรับ', 'bg-amber-100 text-amber-700'],
      accepted: ['รับคำสั่งซื้อแล้ว', 'bg-blue-100 text-blue-700'],
      rejected: ['ถูกปฏิเสธ', 'bg-red-100 text-red-600'],
      completed: ['ซื้อขายสำเร็จ', 'bg-green-100 text-green-700'],
      cancelled: ['ยกเลิกแล้ว', 'bg-gray-100 text-gray-600'],
    }

    return statuses[status] || [status || 'ไม่ทราบสถานะ', 'bg-gray-100 text-gray-600']
  }

  const appointmentStatus = (status) => {
    const statuses = {
      pending: ['รออีกฝ่ายตอบรับ', 'text-amber-700 bg-amber-50'],
      confirmed: ['ยืนยันนัดหมายแล้ว', 'text-green-700 bg-green-50'],
      rejected: ['ถูกปฏิเสธ', 'text-red-600 bg-red-50'],
      cancelled: ['ยกเลิกข้อเสนอ', 'text-gray-500 bg-gray-100'],
    }

    return statuses[status] || [status, 'text-gray-500 bg-gray-100']
  }

  const visibleOrders = orders.filter((order) => {
    if (activeTab === 'buyer') return order.buyer_id === user.id
    if (activeTab === 'seller') return order.seller_id === user.id
    return true
  })

  const formatDate = (date) => {
    if (!date) return '-'

    return new Date(`${date}T00:00:00`).toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div className="min-h-screen bg-[#FFF7FB] text-[#812B53]">
      <header className="sticky top-0 z-30 border-b border-[#F8D8E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition hover:bg-[#FFF0F6]"
          >
            <ArrowLeft size={19} />
            กลับ
          </button>

          <h1 className="text-lg font-bold">คำสั่งซื้อของฉัน</h1>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="rounded-xl p-2 text-[#D9468C] transition hover:bg-[#FFF0F6]"
            title="โหลดข้อมูลใหม่"
          >
            <RefreshCw size={19} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">
        <div className="mb-7">
          <p className="text-sm text-[#C75B8C]">SECOND CHANCE MARKETPLACE</p>
          <h2 className="mt-1 text-2xl font-bold">รายการซื้อขายของคุณ 💗</h2>
          <p className="mt-2 text-sm text-gray-500">
            ตรวจสอบคำสั่งซื้อ ตอบรับรายการ และนัดหมายรับสินค้า
          </p>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-2 rounded-2xl bg-[#F8D8E7] p-1.5">
          {[
            ['all', 'ทั้งหมด'],
            ['buyer', 'รายการที่ซื้อ'],
            ['seller', 'รายการที่ขาย'],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setActiveTab(value)}
              className={`rounded-xl px-2 py-3 text-xs font-semibold transition sm:text-sm ${
                activeTab === value
                  ? 'bg-white text-[#812B53] shadow-sm'
                  : 'text-[#C75B8C] hover:bg-white/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-[#D9468C]">
            <LoaderCircle size={36} className="animate-spin" />
            <p className="mt-3 text-sm">กำลังโหลดคำสั่งซื้อ...</p>
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#EBC4D6] bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF0F6] text-[#D9468C]">
              <ShoppingBag size={32} />
            </div>
            <h3 className="mt-5 font-bold">ยังไม่มีคำสั่งซื้อ</h3>
            <p className="mt-2 text-sm text-gray-500">
              เมื่อคุณซื้อหรือมีคนสั่งซื้อสินค้า รายการจะแสดงที่นี่
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {visibleOrders.map((order) => {
              const isBuyer = order.buyer_id === user.id
              const [statusLabel, statusClass] = statusInfo(order.status)

              const items = order.order_items || []
              const appointments = [...(order.order_appointments || [])]
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

              const pendingAppointment = appointments.find(
                (appointment) => appointment.status === 'pending'
              )

              const myPendingAppointment =
                pendingAppointment?.proposed_by === user.id

              const latestAppointment = appointments[0]
              const form = appointmentForms[order.id] || {}

              return (
                <section
                  key={order.id}
                  className="overflow-hidden rounded-3xl border border-[#F3D6E3] bg-white shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F8D8E7] bg-[#FFFAFC] px-5 py-4">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      {isBuyer ? (
                        <ShoppingBag size={18} className="text-[#D9468C]" />
                      ) : (
                        <Store size={18} className="text-[#D9468C]" />
                      )}
                      {isBuyer ? 'รายการที่คุณซื้อ' : 'รายการที่คุณขาย'}
                    </div>

                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass}`}>
                      {statusLabel}
                    </span>
                  </div>

                  <div className="space-y-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-gray-400">
                        เลขที่คำสั่งซื้อ: {order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(order.created_at).toLocaleString('th-TH')}
                      </p>
                    </div>

                    <div className="space-y-3">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 rounded-2xl bg-[#FFF8FB] p-3"
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F8D8E7] text-[#D9468C]">
                            <Package size={23} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                              {item.title}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              จำนวน 1 ชิ้น
                            </p>
                          </div>

                          <p className="shrink-0 text-sm font-bold text-[#D9468C]">
                            ฿{Number(item.price).toLocaleString('th-TH')}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#F3D6E3] pt-4">
                      <div>
                        <p className="text-xs text-gray-500">วิธีชำระเงิน</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm font-medium">
                          <HandCoins size={16} className="text-[#D9468C]" />
                          เงินสดเมื่อรับสินค้า
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-gray-500">ยอดรวม</p>
                        <p className="mt-1 text-xl font-bold text-[#D9468C]">
                          ฿{Number(order.total_amount).toLocaleString('th-TH')}
                        </p>
                      </div>
                    </div>

                    {order.status === 'pending' && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {!isBuyer && (
                          <>
                            <button
                              disabled={processing}
                              onClick={() => respondToOrder(order.id, 'accepted')}
                              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#D9468C] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#B92E70] disabled:opacity-50"
                            >
                              <CheckCircle2 size={17} />
                              ยอมรับคำสั่งซื้อ
                            </button>

                            <button
                              disabled={processing}
                              onClick={() => respondToOrder(order.id, 'rejected')}
                              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              <XCircle size={17} />
                              ปฏิเสธ
                            </button>
                          </>
                        )}

                        {isBuyer && (
                          <button
                            disabled={processing}
                            onClick={() => cancelOrder(order.id)}
                            className="w-full rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            ยกเลิกคำสั่งซื้อ
                          </button>
                        )}
                      </div>
                    )}

                    {order.status === 'accepted' && (
                      <div className="space-y-4 rounded-2xl border border-[#F3D6E3] bg-[#FFFAFC] p-4">
                        <div>
                          <h3 className="flex items-center gap-2 font-bold">
                            <CalendarDays size={19} className="text-[#D9468C]" />
                            นัดหมายรับสินค้า
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            ทั้งผู้ซื้อและผู้ขายสามารถเสนอวันนัดรับได้
                          </p>
                        </div>

                        {latestAppointment && (
                          <div className="rounded-xl bg-white p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold">
                                {latestAppointment.proposed_by === user.id
                                  ? 'คุณเป็นผู้เสนอ'
                                  : 'อีกฝ่ายเป็นผู้เสนอ'}
                              </span>

                              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${appointmentStatus(latestAppointment.status)[1]}`}>
                                {appointmentStatus(latestAppointment.status)[0]}
                              </span>
                            </div>

                            <div className="mt-3 space-y-2 text-sm">
                              <p className="flex items-center gap-2">
                                <CalendarDays size={16} className="text-[#D9468C]" />
                                {formatDate(latestAppointment.appointment_date)}
                              </p>
                              <p className="flex items-center gap-2">
                                <Clock size={16} className="text-[#D9468C]" />
                                {String(latestAppointment.appointment_time).slice(0, 5)} น.
                              </p>
                              <p className="flex items-center gap-2">
                                <MapPin size={16} className="text-[#D9468C]" />
                                {latestAppointment.location}
                              </p>
                              {latestAppointment.note && (
                                <p className="text-xs text-gray-500">
                                  หมายเหตุ: {latestAppointment.note}
                                </p>
                              )}
                            </div>

                            {latestAppointment.status === 'pending' && !myPendingAppointment && (
                              <div className="mt-4 flex gap-2">
                                <button
                                  disabled={processing}
                                  onClick={() => respondToAppointment(latestAppointment.id, 'confirmed')}
                                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#D9468C] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#B92E70] disabled:opacity-50"
                                >
                                  <CheckCircle2 size={15} />
                                  ยืนยันนัดหมาย
                                </button>

                                <button
                                  disabled={processing}
                                  onClick={() => respondToAppointment(latestAppointment.id, 'rejected')}
                                  className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 px-3 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50 disabled:opacity-50"
                                >
                                  <XCircle size={15} />
                                  ไม่สะดวก
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {!pendingAppointment && (
                          <div className="space-y-3">
                            <p className="text-sm font-semibold">
                              {latestAppointment?.status === 'confirmed'
                                ? 'นัดหมายได้รับการยืนยันแล้ว สามารถเสนอเวลาใหม่ได้หากจำเป็น'
                                : 'เสนอวันและเวลานัดรับสินค้า'}
                            </p>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <label className="text-xs font-medium text-gray-600">
                                วันที่นัดรับ
                                <input
                                  type="date"
                                  min={today}
                                  value={form.date || ''}
                                  onChange={(e) => updateAppointmentForm(order.id, 'date', e.target.value)}
                                  className="mt-1.5 w-full rounded-xl border border-[#F3D6E3] bg-white px-3 py-3 text-sm outline-none focus:border-[#D9468C]"
                                />
                              </label>

                              <label className="text-xs font-medium text-gray-600">
                                เวลานัดรับ
                                <input
                                  type="time"
                                  value={form.time || ''}
                                  onChange={(e) => updateAppointmentForm(order.id, 'time', e.target.value)}
                                  className="mt-1.5 w-full rounded-xl border border-[#F3D6E3] bg-white px-3 py-3 text-sm outline-none focus:border-[#D9468C]"
                                />
                              </label>
                            </div>

                            <label className="block text-xs font-medium text-gray-600">
                              สถานที่นัดรับ
                              <input
                                type="text"
                                value={form.location || ''}
                                onChange={(e) => updateAppointmentForm(order.id, 'location', e.target.value)}
                                placeholder="เช่น หน้าอาคารเรียน โรงอาหาร"
                                className="mt-1.5 w-full rounded-xl border border-[#F3D6E3] bg-white px-3 py-3 text-sm outline-none focus:border-[#D9468C]"
                              />
                            </label>

                            <label className="block text-xs font-medium text-gray-600">
                              หมายเหตุ (ไม่บังคับ)
                              <input
                                type="text"
                                value={form.note || ''}
                                onChange={(e) => updateAppointmentForm(order.id, 'note', e.target.value)}
                                placeholder="รายละเอียดเพิ่มเติม"
                                className="mt-1.5 w-full rounded-xl border border-[#F3D6E3] bg-white px-3 py-3 text-sm outline-none focus:border-[#D9468C]"
                              />
                            </label>

                            <button
                              disabled={processing}
                              onClick={() => proposeAppointment(order.id)}
                              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#812B53] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#A43A6E] disabled:opacity-50"
                            >
                              <Send size={16} />
                              ส่งข้อเสนอนัดหมาย
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {order.status === 'accepted' && !isBuyer && (
                      <div className="rounded-2xl border border-green-100 bg-green-50 p-4">
                        <p className="text-sm font-semibold text-green-800">
                          เมื่อส่งมอบสินค้าและได้รับเงินสดแล้ว
                        </p>
                        <p className="mt-1 text-xs text-green-700">
                          ผู้ขายสามารถยืนยันการรับเงิน เพื่อปิดรายการซื้อขายได้
                        </p>

                        <button
                          disabled={processing}
                          onClick={() => confirmCash(order.id)}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
                        >
                          <HandCoins size={17} />
                          ยืนยันว่าได้รับเงินสดแล้ว
                        </button>
                      </div>
                    )}

                    {order.status === 'completed' && (
                      <div className="flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-700">
                        <CheckCircle2 size={19} />
                        ซื้อขายสำเร็จ ขอบคุณที่ใช้ SECOND CHANCE
                      </div>
                    )}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
