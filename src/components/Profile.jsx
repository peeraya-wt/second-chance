
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  UserRound,
  Camera,
  Save,
  Loader2,
  Phone,
  MessageCircle,
  GraduationCap,
  CalendarDays,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function Profile({ user, onBack }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [displayName, setDisplayName] = useState('')
  const [phone, setPhone] = useState('')
  const [contactInfo, setContactInfo] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('success')

  const studentId = user?.user_metadata?.student_id || '-'

  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : '-'

  useEffect(() => {
    let active = true

    const loadProfile = async () => {
      setLoading(true)

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      if (!active) return

      if (error) {
        console.error('Load profile error:', error)
        setMessage('ไม่สามารถโหลดข้อมูลโปรไฟล์ได้')
        setMessageType('error')
        setLoading(false)
        return
      }

      if (data) {
        setDisplayName(data.display_name || '')
        setPhone(data.phone || '')
        setContactInfo(data.contact_info || '')
        setAvatarUrl(data.avatar_url || '')
      } else {
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            display_name: user.user_metadata?.display_name || ''
          })

        if (insertError) {
          console.error('Create profile error:', insertError)
          setMessage('ไม่สามารถสร้างข้อมูลโปรไฟล์ได้')
          setMessageType('error')
        }
      }

      if (active) setLoading(false)
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [user])

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      setMessage('กรุณาเลือกรูป JPG, PNG หรือ WEBP เท่านั้น')
      setMessageType('error')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage('รูปโปรไฟล์ต้องมีขนาดไม่เกิน 2 MB')
      setMessageType('error')
      return
    }

    setAvatarFile(file)
    setAvatarUrl(URL.createObjectURL(file))
    setMessage('')
  }

  // อัปโหลดรูปโปรไฟล์ พร้อมตรวจสอบบัญชีที่กำลังเข้าสู่ระบบ
  const uploadAvatar = async () => {
    if (!avatarFile) return avatarUrl

    setUploading(true)

    try {
      const {
        data: { user: authUser },
        error: authError
      } = await supabase.auth.getUser()

      if (authError) throw authError

      const fileExt = avatarFile.name.split('.').pop().toLowerCase()
      const filePath = `${user.id}/${Date.now()}.${fileExt}`

      console.log('Avatar upload check:', {
        sameUser: user.id === authUser?.id,
        hasAuthUser: !!authUser,
        filePath,
        bucket: 'avatars'
      })

      if (!authUser || authUser.id !== user.id) {
        throw new Error('Session ผู้ใช้ไม่ตรงกัน กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่')
      }

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, avatarFile, {
  upsert: false,
  contentType: avatarFile.type
})

      if (uploadError) {
        console.error('Avatar upload error:', uploadError)
        throw uploadError
      }

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      return data.publicUrl
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setMessage('')

    if (!displayName.trim()) {
      setMessage('กรุณากรอกชื่อที่ต้องการแสดง')
      setMessageType('error')
      return
    }

    setSaving(true)

    try {
      const newAvatarUrl = await uploadAvatar()

      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          display_name: displayName.trim(),
          avatar_url: newAvatarUrl || null,
          phone: phone.trim() || null,
          contact_info: contactInfo.trim() || null,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        })

      if (error) throw error

      setAvatarUrl(newAvatarUrl || '')
      setAvatarFile(null)

      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          display_name: displayName.trim()
        }
      })

      if (metadataError) {
        console.error('Update user metadata error:', metadataError)
      }

      setMessage('บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว')
      setMessageType('success')
    } catch (error) {
      console.error('Save profile error:', error)
      setMessage(error.message || 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองอีกครั้ง')
      setMessageType('error')
    } finally {
      setSaving(false)
      setUploading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4]">
        <Loader2 className="animate-spin text-[#8B6F55]" size={32} />
        <span className="ml-3 text-sm text-[#8B6F55]">
          กำลังโหลดข้อมูลโปรไฟล์...
        </span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#49392E]">
      <div className="mx-auto max-w-3xl px-5 py-8 md:py-12">

        <button
          type="button"
          onClick={onBack}
          className="mb-7 flex items-center gap-2 text-sm text-[#8B6F55] transition hover:text-[#49392E]"
        >
          <ArrowLeft size={18} />
          กลับหน้าหลัก
        </button>

        <div className="overflow-hidden rounded-3xl border border-[#E9DFD2] bg-white shadow-sm">

          <div className="bg-[#49392E] px-6 py-8 text-center text-white">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C4A484] text-[#49392E]">
              <UserRound size={25} />
            </div>

            <h1 className="text-2xl font-bold">โปรไฟล์ของฉัน</h1>
            <p className="mt-2 text-sm text-[#E9DFD2]">
              จัดการข้อมูลสมาชิก SECOND CHANCE
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-7 p-5 md:p-8">

            <div className="flex flex-col items-center">
              <div className="relative">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-[#E9DFD2] bg-[#FAF8F4]">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="รูปโปรไฟล์"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound size={48} className="text-[#C4A484]" />
                  )}
                </div>

                <label
                  htmlFor="profile-avatar"
                  className="absolute bottom-0 right-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#49392E] text-white transition hover:bg-[#6B5543]"
                  title="เปลี่ยนรูปโปรไฟล์"
                >
                  <Camera size={18} />
                </label>

                <input
                  id="profile-avatar"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>

              <p className="mt-3 text-sm font-medium">รูปโปรไฟล์</p>
              <p className="mt-1 text-xs text-gray-400">
                JPG, PNG หรือ WEBP ขนาดไม่เกิน 2 MB
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                ชื่อที่แสดงบนเว็บไซต์ <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <UserRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A18469]" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={60}
                  placeholder="กรอกชื่อที่ต้องการแสดง"
                  className="w-full rounded-xl border border-[#E9DFD2] bg-[#FAF8F4] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#C4A484]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">รหัสนักศึกษา</label>
              <div className="relative">
                <GraduationCap size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A18469]" />
                <input
                  type="text"
                  value={studentId}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-[#E9DFD2] bg-gray-100 py-3 pl-11 pr-4 text-sm text-gray-500 outline-none"
                />
              </div>
              <p className="mt-1 text-xs text-gray-400">
                รหัสนักศึกษาไม่สามารถแก้ไขได้
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">เบอร์โทรศัพท์</label>
              <div className="relative">
                <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A18469]" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={20}
                  placeholder="กรอกเบอร์โทรศัพท์"
                  className="w-full rounded-xl border border-[#E9DFD2] bg-[#FAF8F4] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#C4A484]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">ช่องทางติดต่อเพิ่มเติม</label>
              <div className="relative">
                <MessageCircle size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A18469]" />
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  maxLength={100}
                  placeholder="เช่น LINE ID: yourlineid"
                  className="w-full rounded-xl border border-[#E9DFD2] bg-[#FAF8F4] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#C4A484]"
                />
              </div>
              <p className="mt-1 text-xs text-gray-400">
                ผู้ซื้อสามารถใช้ข้อมูลนี้ติดต่อผู้ขายได้
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">วันที่สมัครสมาชิก</label>
              <div className="relative">
                <CalendarDays size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A18469]" />
                <input
                  type="text"
                  value={joinedDate}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-[#E9DFD2] bg-gray-100 py-3 pl-11 pr-4 text-sm text-gray-500 outline-none"
                />
              </div>
            </div>

            {message && (
              <div
                className={`flex items-start gap-2 rounded-xl p-4 text-sm ${
                  messageType === 'success'
                    ? 'bg-green-50 text-green-700'
                    : 'bg-red-50 text-red-600'
                }`}
              >
                {messageType === 'success'
                  ? <CheckCircle2 size={18} className="shrink-0" />
                  : <AlertCircle size={18} className="shrink-0" />
                }
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving || uploading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#49392E] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#6B5543] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving || uploading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  กำลังบันทึก...
                </>
              ) : (
                <>
                  <Save size={18} />
                  บันทึกข้อมูลโปรไฟล์
                </>
              )}
            </button>

          </form>
        </div>

        <p className="mt-5 text-center text-xs text-[#A18469]">
          SECOND CHANCE · GIVE ITEMS A NEW LIFE
        </p>

      </div>
    </div>
  )
}

export default Profile
