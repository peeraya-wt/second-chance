
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  ShieldCheck,
  Lock,
  UserRound,
  Eye,
  EyeOff,
  ArrowLeft,
  Sparkles,
} from 'lucide-react'

export default function AdminLogin() {
  const [studentId, setStudentId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    if (!/^\d{11}$/.test(studentId)) {
      setError('กรุณากรอกรหัสนักศึกษา 11 หลัก')
      return
    }

    if (!password) {
      setError('กรุณากรอกรหัสผ่าน')
      return
    }

    setLoading(true)

    try {
      const email = `${studentId}@secondchance.invalid`

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        })

      if (loginError) throw loginError

      const { data: admin, error: adminError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle()

      if (adminError) {
        await supabase.auth.signOut()
        throw adminError
      }

      if (!admin) {
        await supabase.auth.signOut()
        setError('บัญชีนี้ไม่มีสิทธิ์เข้าใช้งานสำหรับผู้ดูแลระบบ')
        return
      }

      window.location.href = '/admin'
    } catch (err) {
      setError(err.message || 'เข้าสู่ระบบไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-deco admin-deco-one">🌸</div>
      <div className="admin-login-deco admin-deco-two">♡</div>
      <div className="admin-login-deco admin-deco-three">✨</div>
      <div className="admin-login-deco admin-deco-four">🛍️</div>

      <div className="admin-login-card">

        <div className="admin-login-top">
          <div className="admin-login-icon">
            <ShieldCheck size={42} />
            <span>🎀</span>
          </div>

          <div className="admin-login-brand">
            SECOND CHANCE
          </div>

          <div className="admin-login-label">
            <Sparkles size={15} />
            ADMIN LOGIN
            <Sparkles size={15} />
          </div>

          <h1>ยินดีต้อนรับผู้ดูแล 💗</h1>

          <p>
            เข้าสู่ระบบเพื่อดูแลพื้นที่แห่งการส่งต่อสิ่งดี ๆ
          </p>
        </div>

        <form onSubmit={handleLogin} className="admin-login-form">

          <div className="admin-login-field">
            <label>รหัสนักศึกษา</label>

            <div className="admin-login-input">
              <UserRound size={19} />

              <input
                type="text"
                inputMode="numeric"
                maxLength={11}
                value={studentId}
                onChange={(e) =>
                  setStudentId(e.target.value.replace(/\D/g, '').slice(0, 11))
                }
                placeholder="กรอกรหัสนักศึกษา 11 หลัก"
                required
              />

              <span className="admin-field-deco">🌷</span>
            </div>
          </div>

          <div className="admin-login-field">
            <label>รหัสผ่าน</label>

            <div className="admin-login-input">
              <Lock size={19} />

              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่าน"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="แสดงหรือซ่อนรหัสผ่าน"
              >
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="admin-login-message">
              <span>🥺</span>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="admin-login-submit"
          >
            <span>
              {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ Admin'}
            </span>
            {!loading && <span>♡</span>}
          </button>

        </form>

        <button
          type="button"
          onClick={() => {
            window.location.href = '/'
          }}
          className="admin-login-back"
        >
          <ArrowLeft size={16} />
          กลับสู่หน้าหลัก
        </button>

        <div className="admin-login-footer">
          Made with love ♡ SECOND CHANCE 2026
        </div>

      </div>
    </div>
  )
}
