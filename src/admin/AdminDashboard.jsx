
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  ShieldCheck,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  LogOut,
  RefreshCw,
  AlertCircle,
  ArrowLeft,
  UserRound,
  Phone,
  GraduationCap,
} from 'lucide-react'

// ค้นหาค่าจากชื่อคอลัมน์ที่อาจแตกต่างกัน
const getValue = (row, keys) => {
  for (const key of keys) {
    const value = row?.[key]
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }
  return ''
}

const formatDate = (date) => {
  if (!date) return '-'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return '-'

  return parsedDate.toLocaleDateString('th-TH')
}

const getOrderStatus = (status) => {
  const statuses = {
    pending: 'รอผู้ขายยืนยัน',
    accepted: 'ผู้ขายยอมรับแล้ว',
    rejected: 'ผู้ขายปฏิเสธ',
    cancelled: 'ยกเลิกแล้ว',
    completed: 'สำเร็จแล้ว',
  }

  return statuses[status] || status || 'ไม่ระบุ'
}

const getOrderStatusColor = (status) => {
  const colors = {
    pending: 'bg-yellow-100 text-yellow-700',
    accepted: 'bg-blue-100 text-blue-700',
    rejected: 'bg-red-100 text-red-700',
    cancelled: 'bg-gray-100 text-gray-600',
    completed: 'bg-green-100 text-green-700',
  }

  return colors[status] || 'bg-pink-100 text-pink-600'
}

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [products, setProducts] = useState([])
  const [members, setMembers] = useState([])
  const [orders, setOrders] = useState([])

  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    sold: 0,
    members: 0,
  })

  const loadDashboard = async () => {
    setError('')

    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession()

    if (sessionError || !sessionData.session?.user) {
      window.location.href = '/admin/login'
      return
    }

    const currentUser = sessionData.session.user

    const { data: admin, error: adminError } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', currentUser.id)
      .maybeSingle()

    if (adminError) {
      setError('ไม่สามารถตรวจสอบสิทธิ์ผู้ดูแลได้: ' + adminError.message)
      return
    }

    if (!admin) {
      await supabase.auth.signOut()
      window.location.href = '/admin/login'
      return
    }

    // โหลดสินค้าล่าสุด
    const { data: productData, error: productError } = await supabase
      .from('products')
      .select('id, title, price, status, created_at')
      .order('created_at', { ascending: false })
      .limit(8)

    if (productError) {
      setError('ไม่สามารถโหลดข้อมูลสินค้าได้: ' + productError.message)
      return
    }

    setProducts(productData || [])

    // นับจำนวนสินค้าจริงทั้งหมด
    const [
      totalResult,
      availableResult,
      soldResult,
    ] = await Promise.all([
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('products').select('*', { count: 'exact', head: true }).eq('status', 'available'),
      supabase.from('products').select('*', { count: 'exact', head: true }).eq('status', 'sold'),
    ])

    const countError =
      totalResult.error ||
      availableResult.error ||
      soldResult.error

    if (countError) {
      setError('ไม่สามารถนับจำนวนสินค้าได้: ' + countError.message)
      return
    }

        // โหลดรายชื่อสมาชิกจาก profiles
    const { data: memberData, error: memberError } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })

    if (memberError) {
      setError('ไม่สามารถโหลดรายชื่อสมาชิกได้: ' + memberError.message)
      return
    }

    // โหลดรหัสนักศึกษาจาก student_registry
    const { data: registryData, error: registryError } = await supabase
      .from('student_registry')
      .select('user_id, student_id')

    if (registryError) {
      setError('ไม่สามารถโหลดรหัสนักศึกษาได้: ' + registryError.message)
      return
    }

    // จับคู่รหัสนักศึกษากับสมาชิกด้วย user_id
    const registryMap = new Map(
      (registryData || []).map((item) => [
        item.user_id,
        item.student_id,
      ])
    )

    const membersWithStudentId = (memberData || []).map((member) => ({
      ...member,
      student_id:
        getValue(member, ['student_id', 'student_code']) ||
        registryMap.get(member.user_id || member.id) ||
        '',
    }))

    setMembers(membersWithStudentId)

    // โหลดคำสั่งซื้อล่าสุด
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select(`
        id,
        buyer_id,
        seller_id,
        total_amount,
        status,
        payment_method,
        shipping_status,
        created_at,
        order_items (
          id,
          title,
          price,
          status
        )
      `)
      .order('created_at', { ascending: false })
      .limit(20)

    if (orderError) {
      setError('ไม่สามารถโหลดคำสั่งซื้อได้: ' + orderError.message)
      return
    }

    
    // จับคู่รหัสผู้ซื้อและผู้ขายกับชื่อสมาชิกจาก profiles
    const memberMap = new Map(
      (membersWithStudentId || []).map((member) => [
        member.user_id || member.id,
        getValue(member, [
          'display_name',
          'full_name',
          'name',
          'username',
        ]) || 'ไม่ระบุชื่อ',
      ])
    )

    const ordersWithNames = (orderData || []).map((order) => ({
      ...order,
      buyer_name: memberMap.get(order.buyer_id) || 'ไม่พบชื่อสมาชิก',
      seller_name: memberMap.get(order.seller_id) || 'ไม่พบชื่อสมาชิก',
    }))

    setOrders(ordersWithNames)


    setStats({
      total: totalResult.count || 0,
      available: availableResult.count || 0,
      sold: soldResult.count || 0,
      members: membersWithStudentId.length,
    })
  }

  useEffect(() => {
    const start = async () => {
      await loadDashboard()
      setLoading(false)
    }

    start()
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadDashboard()
    setRefreshing(false)
  }

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut({
      scope: 'global',
    })

    if (error) {
      setError('ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง')
      return
    }

    window.location.href = '/admin/login'
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF7FB]">
        <div className="text-center">
          <ShieldCheck
            size={46}
            className="mx-auto animate-pulse text-[#D9468C]"
          />
          <p className="mt-4 text-sm text-[#D9468C]">
            กำลังตรวจสอบสิทธิ์ผู้ดูแล...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FFF7FB] text-[#812B53]">

      {/* Header */}
      <header className="border-b border-pink-100 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#812B53] text-white">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h1 className="font-bold tracking-wide">
                SECOND CHANCE
              </h1>
              <p className="text-xs text-[#D9468C]">
                ADMIN DASHBOARD
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                window.location.href = '/'
              }}
              className="flex items-center gap-2 rounded-xl border border-pink-100 px-3 py-2 text-xs sm:text-sm hover:bg-pink-50"
            >
              <ArrowLeft size={16} />
              หน้าเว็บไซต์
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl bg-[#D9468C] px-3 py-2 text-sm font-semibold text-white hover:bg-[#C52D76]"
            >
              <LogOut size={16} />
              ออกจากระบบ
            </button>
          </div>

        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">

        {/* Welcome */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <LayoutDashboard size={25} />
              <h2 className="text-2xl font-bold">
                ภาพรวมระบบ
              </h2>
            </div>

            <p className="mt-2 text-sm text-[#C75B8C]">
              ยินดีต้อนรับสู่ระบบจัดการเว็บไซต์ SECOND CHANCE
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 rounded-xl border border-pink-200 bg-white px-4 py-3 text-sm font-semibold transition hover:bg-pink-50 disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? 'animate-spin' : ''}
            />
            รีเฟรชข้อมูล
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
            <AlertCircle size={20} className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-2xl border border-pink-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">สมาชิกทั้งหมด</p>
                <h3 className="mt-2 text-3xl font-bold">
                  {stats.members.toLocaleString('th-TH')}
                </h3>
              </div>
              <div className="rounded-2xl bg-pink-100 p-4 text-[#D9468C]">
                <Users size={27} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-pink-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">สินค้าทั้งหมด</p>
                <h3 className="mt-2 text-3xl font-bold">
                  {stats.total.toLocaleString('th-TH')}
                </h3>
              </div>
              <div className="rounded-2xl bg-pink-100 p-4 text-[#D9468C]">
                <Package size={27} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-pink-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">สินค้าที่กำลังขาย</p>
                <h3 className="mt-2 text-3xl font-bold">
                  {stats.available.toLocaleString('th-TH')}
                </h3>
              </div>
              <div className="rounded-2xl bg-purple-100 p-4 text-purple-500">
                <ShoppingBag size={27} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-pink-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">สินค้าที่ขายแล้ว</p>
                <h3 className="mt-2 text-3xl font-bold">
                  {stats.sold.toLocaleString('th-TH')}
                </h3>
              </div>
              <div className="rounded-2xl bg-rose-100 p-4 text-rose-500">
                <ShoppingBag size={27} />
              </div>
            </div>
          </div>

        </div>

        {/* Members */}
        <section className="mb-8 overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-pink-100 px-6 py-5">
            <div>
              <h3 className="font-bold">รายชื่อสมาชิกทั้งหมด</h3>
              <p className="mt-1 text-xs text-gray-500">
                สมาชิกที่มีข้อมูลอยู่ในระบบ
              </p>
            </div>

            <Users className="text-[#D9468C]" size={24} />
          </div>

          {members.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-400">
              ยังไม่มีข้อมูลสมาชิกในตาราง profiles
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">

                <thead className="bg-[#FFF7FB] text-[#C75B8C]">
                  <tr>
                    <th className="px-6 py-4">ลำดับ</th>
                    <th className="px-6 py-4">ชื่อสมาชิก</th>
                    <th className="px-6 py-4">รหัสนักศึกษา</th>
                    <th className="px-6 py-4">เบอร์โทรศัพท์</th>
                    <th className="px-6 py-4">วันที่สมัคร</th>
                  </tr>
                </thead>

                <tbody>
                  {members.map((member, index) => {
                    const name = getValue(member, [
                      'display_name',
                      'full_name',
                      'name',
                      'username',
                    ])

                    const studentId = getValue(member, [
                      'student_id',
                      'student_code',
                    ])

                    const phone = getValue(member, [
                      'phone',
                      'phone_number',
                      'telephone',
                      'contact_info',
                    ])

                    const joinedDate = getValue(member, [
                      'created_at',
                    ])

                    return (
                      <tr
                        key={member.id || member.user_id || index}
                        className="border-t border-pink-50 hover:bg-[#FFF9FC]"
                      >
                        <td className="px-6 py-4 text-gray-400">
                          {index + 1}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 font-medium">
                            <UserRound
                              size={17}
                              className="text-[#D9468C]"
                            />
                            {name || 'ไม่ระบุชื่อ'}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <GraduationCap
                              size={17}
                              className="text-[#D9468C]"
                            />
                            {studentId || '-'}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Phone
                              size={15}
                              className="text-[#D9468C]"
                            />
                            {phone || '-'}
                          </div>
                        </td>

                        <td className="px-6 py-4 text-gray-500">
                          {formatDate(joinedDate)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>

              </table>
            </div>
          )}

        </section>

        {/* Products */}
        <section className="overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-pink-100 px-6 py-5">
            <div>
              <h3 className="font-bold">รายการสินค้าล่าสุด</h3>
              <p className="mt-1 text-xs text-gray-500">
                แสดงสินค้าไม่เกิน 8 รายการล่าสุด
              </p>
            </div>

            <Package className="text-[#D9468C]" size={23} />
          </div>

          {products.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-400">
              ยังไม่มีรายการสินค้า
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">

                <thead className="bg-[#FFF7FB] text-[#C75B8C]">
                  <tr>
                    <th className="px-6 py-4">ชื่อสินค้า</th>
                    <th className="px-6 py-4">ราคา</th>
                    <th className="px-6 py-4">สถานะ</th>
                    <th className="px-6 py-4">วันที่ลงขาย</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="border-t border-pink-50"
                    >
                      <td className="px-6 py-4 font-medium">
                        {product.title}
                      </td>

                      <td className="px-6 py-4">
                        {Number(product.price || 0).toLocaleString('th-TH')} บาท
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs ${
                            product.status === 'available'
                              ? 'bg-green-100 text-green-700'
                              : product.status === 'sold'
                                ? 'bg-gray-100 text-gray-600'
                                : 'bg-pink-100 text-pink-600'
                          }`}
                        >
                          {product.status === 'available'
                            ? 'กำลังขาย'
                            : product.status === 'sold'
                              ? 'ขายแล้ว'
                              : product.status || 'ไม่ระบุ'}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-gray-500">
                        {formatDate(product.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>


        {/* Orders */}
        <section className="mb-8 overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-pink-100 px-6 py-5">
            <div>
              <h3 className="font-bold">จัดการคำสั่งซื้อ</h3>
              <p className="mt-1 text-xs text-gray-500">
                แสดงคำสั่งซื้อล่าสุดไม่เกิน 20 รายการ
              </p>
            </div>

            <ShoppingBag className="text-[#D9468C]" size={24} />
          </div>

          {orders.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-400">
              ยังไม่มีคำสั่งซื้อในระบบ
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">

                <thead className="bg-[#FFF7FB] text-[#C75B8C]">
                  <tr>
                    <th className="px-5 py-4">คำสั่งซื้อ</th>
                    <th className="px-5 py-4">ผู้ซื้อ</th>
                    <th className="px-5 py-4">ผู้ขาย</th>
                    <th className="px-5 py-4">รายการสินค้า</th>
                    <th className="px-5 py-4">ยอดรวม</th>
                    <th className="px-5 py-4">การชำระเงิน</th>
                    <th className="px-5 py-4">สถานะ</th>
                    <th className="px-5 py-4">วันที่สั่งซื้อ</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-t border-pink-50 align-top hover:bg-[#FFF9FC]"
                    >
                      <td className="px-5 py-4 font-medium">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {order.buyer_name}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {order.seller_name}
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-2">
                          {(order.order_items || []).map((item) => (
                            <div key={item.id}>
                              <p className="font-medium">
                                {item.title}
                              </p>
                              <p className="text-xs text-gray-400">
                                {Number(item.price || 0).toLocaleString('th-TH')} บาท
                              </p>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td className="px-5 py-4 font-semibold">
                        {Number(order.total_amount || 0).toLocaleString('th-TH')} บาท
                      </td>

                      <td className="px-5 py-4">
                        {order.payment_method === 'cash_on_delivery'
                          ? 'เงินสดเมื่อรับสินค้า'
                          : order.payment_method || '-'}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs ${getOrderStatusColor(order.status)}`}>
                          {getOrderStatus(order.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-gray-500">
                        {formatDate(order.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>

        <p className="mt-8 text-center text-xs text-[#C75B8C]">
          © 2026 SECOND CHANCE ADMIN SYSTEM
        </p>

      </main>
    </div>
  )
}
