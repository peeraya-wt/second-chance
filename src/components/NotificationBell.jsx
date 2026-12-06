
import { useEffect, useState } from 'react'
import {
  Bell,
  Heart,
  PackageCheck,
  ShoppingBag,
  CalendarDays,
  CircleCheck,
  CircleX,
  Info,
  CheckCheck,
  Trash2,
  X,
  LoaderCircle
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function NotificationBell({ user, onProductClick, onOrdersClick }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [error, setError] = useState('')

  const unreadCount = notifications.filter(
    item => !item.is_read
  ).length

  // โหลดรายการแจ้งเตือน
  const fetchNotifications = async () => {
    if (!user?.id) return

    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30)

    if (error) {
      console.error('Fetch notifications error:', error)
      setError('ไม่สามารถโหลดการแจ้งเตือนได้')
    } else {
      setNotifications(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchNotifications()
  }, [user?.id])

  // เปิดและปิดหน้าต่างแจ้งเตือน
  const toggleNotifications = () => {
    const nextState = !isOpen
    setIsOpen(nextState)

    if (nextState) {
      fetchNotifications()
    }
  }

  // อ่านแจ้งเตือนรายการเดียว
  const markAsRead = async (notificationId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('recipient_id', user.id)

    if (error) {
      console.error('Mark as read error:', error)
      return false
    }

    setNotifications(prev =>
      prev.map(item =>
        item.id === notificationId
          ? { ...item, is_read: true }
          : item
      )
    )

    return true
  }

  // อ่านการแจ้งเตือนทั้งหมด
  const markAllAsRead = async () => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_id', user.id)
      .eq('is_read', false)

    if (error) {
      console.error('Mark all as read error:', error)
      return
    }

    setNotifications(prev =>
      prev.map(item => ({ ...item, is_read: true }))
    )
  }

  // ลบแจ้งเตือน
  const deleteNotification = async (notificationId) => {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId)
      .eq('recipient_id', user.id)

    if (error) {
      console.error('Delete notification error:', error)
      return
    }

    setNotifications(prev =>
      prev.filter(item => item.id !== notificationId)
    )
  }

  // ประเภทการแจ้งเตือนเกี่ยวกับคำสั่งซื้อและนัดหมาย
  const orderNotificationTypes = [
    'order',
    'new_order',
    'order_accepted',
    'order_rejected',
    'order_completed',
    'order_cancelled',
    'appointment_proposed',
    'appointment_response'
  ]

  // เลือกไอคอนและสีตามประเภทแจ้งเตือน
  const getNotificationIcon = (type) => {
    switch (type) {
      case 'favorite':
        return <Heart size={19} className="text-pink-500" />

      case 'product_status':
        return <PackageCheck size={19} className="text-emerald-600" />

      case 'order':
      case 'new_order':
        return <ShoppingBag size={19} className="text-pink-600" />

      case 'order_accepted':
        return <CircleCheck size={19} className="text-emerald-600" />

      case 'order_rejected':
      case 'order_cancelled':
        return <CircleX size={19} className="text-red-500" />

      case 'order_completed':
        return <PackageCheck size={19} className="text-emerald-600" />

      case 'appointment_proposed':
      case 'appointment_response':
        return <CalendarDays size={19} className="text-violet-500" />

      default:
        return <Info size={19} className="text-pink-500" />
    }
  }

  // แปลงวันที่
  const formatDate = (date) => {
    return new Date(date).toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // เมื่อกดแจ้งเตือน
  const handleNotificationClick = async (item) => {
    if (!item.is_read) {
      await markAsRead(item.id)
    }

    setIsOpen(false)

    // แจ้งเตือนเกี่ยวกับสินค้า
    if (item.product_id && onProductClick) {
      onProductClick(item.product_id)
      return
    }

    // แจ้งเตือนคำสั่งซื้อและนัดหมาย
    if (
      orderNotificationTypes.includes(item.type) &&
      onOrdersClick
    ) {
      onOrdersClick()
    }
  }

  if (!user?.id) return null

  return (
    <div className="relative">

      {/* ปุ่มกระดิ่งแจ้งเตือน */}
      <button
        onClick={toggleNotifications}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#812B53] transition hover:bg-pink-50"
        title="การแจ้งเตือน"
        aria-label="การแจ้งเตือน"
      >
        <Bell size={21} />

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* หน้าต่างแจ้งเตือน */}
      {isOpen && (
        <>
          <button
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setIsOpen(false)}
            aria-label="ปิดหน้าต่างแจ้งเตือน"
          />

          <div className="fixed right-3 top-24 z-50 w-[calc(100vw-24px)] max-w-[360px] overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-xl md:absolute md:right-0 md:top-12 md:w-[min(360px,calc(100vw-24px))]">

            {/* Header */}
            <div className="flex items-center justify-between border-b border-pink-100 px-4 py-4">
              <div>
                <h3 className="font-semibold text-[#812B53]">
                  การแจ้งเตือน
                </h3>

                <p className="text-xs text-gray-500">
                  {unreadCount > 0
                    ? `คุณมี ${unreadCount} รายการที่ยังไม่ได้อ่าน`
                    : 'คุณอ่านการแจ้งเตือนครบแล้ว'}
                </p>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 text-gray-400 transition hover:bg-pink-50 hover:text-pink-600"
                aria-label="ปิด"
              >
                <X size={18} />
              </button>
            </div>

            {/* Actions */}
            {notifications.length > 0 && (
              <div className="flex justify-end border-b border-pink-50 px-4 py-2">
                <button
                  onClick={markAllAsRead}
                  disabled={unreadCount === 0}
                  className="flex items-center gap-1.5 text-xs text-pink-600 transition hover:text-pink-800 disabled:opacity-40"
                >
                  <CheckCheck size={15} />
                  อ่านทั้งหมด
                </button>
              </div>
            )}

            {/* Notification List */}
            <div className="max-h-[400px] overflow-y-auto">

              {loading ? (
                <div className="flex justify-center py-10">
                  <LoaderCircle className="animate-spin text-pink-500" />
                </div>
              ) : error ? (
                <div className="px-4 py-10 text-center text-sm text-red-500">
                  {error}

                  <button
                    onClick={fetchNotifications}
                    className="mt-2 block w-full text-pink-600 underline"
                  >
                    ลองอีกครั้ง
                  </button>
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-pink-50">
                    <Bell size={25} className="text-pink-300" />
                  </div>

                  <p className="font-medium text-[#812B53]">
                    ยังไม่มีการแจ้งเตือน
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    เมื่อมีกิจกรรมใหม่จะแสดงที่นี่
                  </p>
                </div>
              ) : (
                notifications.map(item => (
                  <div
                    key={item.id}
                    className={`group flex gap-3 border-b border-pink-50 px-4 py-3 transition hover:bg-pink-50/70 ${
                      !item.is_read
                        ? 'bg-pink-50/50'
                        : 'bg-white'
                    }`}
                  >
                    <button
                      onClick={() => handleNotificationClick(item)}
                      className="flex min-w-0 flex-1 gap-3 text-left"
                    >
                      <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-50">
                        {getNotificationIcon(item.type)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-2">
                          <p
                            className={`text-sm ${
                              !item.is_read
                                ? 'font-semibold text-[#812B53]'
                                : 'font-medium text-gray-600'
                            }`}
                          >
                            {item.title}
                          </p>

                          {!item.is_read && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-pink-500" />
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-relaxed text-gray-500">
                          {item.message}
                        </p>

                        <p className="mt-2 text-[10px] text-gray-400">
                          {formatDate(item.created_at)}
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => deleteNotification(item.id)}
                      className="self-start rounded-lg p-2 text-gray-300 opacity-100 transition hover:bg-red-50 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100"
                      title="ลบการแจ้งเตือน"
                      aria-label="ลบการแจ้งเตือน"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}

            </div>

            {/* Footer */}
            <div className="border-t border-pink-100 bg-pink-50/50 px-4 py-3 text-center">
              <p className="text-[11px] text-pink-400">
                SECOND CHANCE · Notification Center
              </p>
            </div>

          </div>
        </>
      )}

    </div>
  )
}

export default NotificationBell
