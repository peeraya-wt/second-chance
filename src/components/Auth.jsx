
import { useState } from 'react'
import {
  GraduationCap,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  UserRound,
  Recycle
} from 'lucide-react'
import { supabase } from '../lib/supabase'

function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false)
  const [studentId, setStudentId] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // สร้างอีเมลภายในจากรหัสนักศึกษา
  const getAuthEmail = (id) => {
    return `${id}@secondchance.invalid`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    const cleanStudentId = studentId.trim()

    // ตรวจสอบรหัสนักศึกษา
    if (!/^[0-9]{11}$/.test(cleanStudentId)) {
      setError('กรุณากรอกรหัสนักศึกษาเป็นตัวเลข 11 หลัก')
      return
    }

    // ตรวจสอบรหัสผ่าน
    if (password.length < 6) {
      setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
      return
    }

    if (isRegister && password !== confirmPassword) {
      setError('รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง')
      return
    }

    setLoading(true)

    try {
      const authEmail = getAuthEmail(cleanStudentId)

      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail,
          password,
          options: {
            data: {
              student_id: cleanStudentId
            }
          }
        })

        if (error) {
          const errorMessage = error.message.toLowerCase()

          if (
            errorMessage.includes('duplicate key') ||
            errorMessage.includes('unique constraint') ||
            errorMessage.includes('already registered') ||
            errorMessage.includes('already exists')
          ) {
            throw new Error(
              'รหัสนักศึกษานี้ถูกใช้สมัครสมาชิกแล้ว'
            )
          }

          throw error
        }

        if (data.session) {
          onLogin?.(data.session.user)
        } else {
          setMessage('สมัครสมาชิกสำเร็จ! สามารถเข้าสู่ระบบได้เลย')
          setIsRegister(false)
          setPassword('')
          setConfirmPassword('')
        }
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: authEmail,
            password
          })

        if (error) throw error

        onLogin?.(data.user)
      }
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-layout">

        {/* ฝั่งซ้าย */}
        <section className="auth-visual">
          <div className="auth-visual-overlay" />

          <div className="auth-visual-content">
            <div className="auth-logo">
              <Recycle size={25} />
              <span>SECOND CHANCE</span>
            </div>

            <div className="auth-visual-text">
              <span className="auth-eyebrow">
                GIVE ITEMS A NEW LIFE
              </span>

              <h1>
                ของที่คุณไม่ใช้<br />
                อาจเป็นสิ่งที่ใคร<br />
                <span>กำลังตามหา</span>
              </h1>

              <p>
                ส่งต่อสิ่งของดี ๆ ให้กับคนที่ต้องการ
                เริ่มต้นโอกาสใหม่ไปด้วยกัน
              </p>
            </div>

            <div className="auth-visual-bottom">
              <span>BUY LESS. SHARE MORE.</span>
              <span>© SECOND CHANCE 2026</span>
            </div>
          </div>
        </section>

        {/* ฝั่งขวา */}
        <section className="auth-form-section">
          <div className="auth-form-card">

            <div className="auth-mobile-logo">
              <Recycle size={23} />
              SECOND CHANCE
            </div>

            <div className="auth-heading">
              <span className="auth-welcome">
                WELCOME TO SECOND CHANCE
              </span>

              <h2>
                {isRegister ? 'สร้างบัญชีใหม่' : 'ยินดีต้อนรับกลับ'}
              </h2>

              <p>
                {isRegister
                  ? 'มาเป็นส่วนหนึ่งของการส่งต่อสิ่งดี ๆ กันเถอะ'
                  : 'เข้าสู่ระบบเพื่อค้นพบสิ่งของชิ้นใหม่ของคุณ'}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={!isRegister ? 'active' : ''}
                onClick={() => {
                  setIsRegister(false)
                  setError('')
                  setMessage('')
                }}
              >
                เข้าสู่ระบบ
              </button>

              <button
                type="button"
                className={isRegister ? 'active' : ''}
                onClick={() => {
                  setIsRegister(true)
                  setError('')
                  setMessage('')
                }}
              >
                สมัครสมาชิก
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label className="auth-label">
                รหัสนักศึกษา
              </label>

              <div className="auth-input-wrap">
                <GraduationCap size={18} />

                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="กรอกรหัสนักศึกษา 11 หลัก"
                  value={studentId}
                  onChange={(e) => {
                    setStudentId(
                      e.target.value.replace(/\D/g, '').slice(0, 11)
                    )
                  }}
                  maxLength={11}
                  required
                />
              </div>

              <label className="auth-label">
                รหัสผ่าน
              </label>

              <div className="auth-input-wrap">
                <Lock size={18} />

                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="กรอกรหัสผ่าน"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>
              </div>

              {isRegister && (
                <>
                  <label className="auth-label">
                    ยืนยันรหัสผ่าน
                  </label>

                  <div className="auth-input-wrap">
                    <Lock size={18} />

                    <input
                      type="password"
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      required
                    />
                  </div>
                </>
              )}

              {error && (
                <div className="auth-error">
                  {error}
                </div>
              )}

              {message && (
                <div className="auth-success">
                  {message}
                </div>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading
                  ? 'กำลังดำเนินการ...'
                  : isRegister
                    ? 'สร้างบัญชี'
                    : 'เข้าสู่ระบบ'}

                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="auth-divider">
              <span>หรือ</span>
            </div>

            <p className="auth-switch">
              {isRegister ? 'มีบัญชีอยู่แล้ว?' : 'ยังไม่มีบัญชี?'}

              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister)
                  setError('')
                  setMessage('')
                }}
              >
                {isRegister ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
              </button>
            </p>

            <div className="auth-footer">
              <UserRound size={15} />
              <span>
                พื้นที่สำหรับนักศึกษาที่ต้องการส่งต่อสิ่งดี ๆ
              </span>
            </div>

          </div>
        </section>
      </div>
    </div>
  )
}

export default Auth
