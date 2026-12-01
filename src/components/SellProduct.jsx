
import { useState, useEffect, useRef } from 'react'
import {
  ArrowLeft, Upload, X, ImagePlus, Tag, Package,
  BadgeCheck, LoaderCircle, Phone, MessageCircle
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const categories = [
  'อุปกรณ์ไอที',
  'หนังสือเรียน',
  'เสื้อผ้า',
  'ของใช้ทั่วไป',
  'อุปกรณ์การเรียน',
  'อื่น ๆ'
]

const conditions = [
  { value: 'new', label: 'มือหนึ่ง' },
  { value: 'like_new', label: 'เหมือนใหม่' },
  { value: 'good', label: 'สภาพดี' },
  { value: 'fair', label: 'พอใช้' }
]

function SellProduct({ user, onCancel, onSuccess, showToast }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState('')
  const [condition, setCondition] = useState('good')
  const [phone, setPhone] = useState('')
  const [contactInfo, setContactInfo] = useState('')
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const previewUrls = useRef(new Set())

  useEffect(() => {
    return () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
      previewUrls.current.clear()
    }
  }, [])

  const handleImages = (e) => {
    const selected = Array.from(e.target.files || [])
    const remaining = 5 - images.length
    const allowed = selected.slice(0, remaining)

    const validFiles = allowed.filter((file) =>
      file.type.startsWith('image/') &&
      file.size <= 5 * 1024 * 1024
    )

    if (selected.length > remaining) {
      setError('เลือกรูปได้สูงสุด 5 รูป')
    } else if (validFiles.length !== allowed.length) {
      setError('ไฟล์ต้องเป็นรูปภาพและมีขนาดไม่เกิน 5 MB ต่อรูป')
    } else {
      setError('')
    }

    const newImages = validFiles.map((file) => {
      const previewUrl = URL.createObjectURL(file)
      previewUrls.current.add(previewUrl)

      return { file, previewUrl }
    })

    setImages((previous) => [...previous, ...newImages].slice(0, 5))
    e.target.value = ''
  }

  const removeImage = (index) => {
    setImages((previous) => {
      const target = previous[index]

      if (target) {
        URL.revokeObjectURL(target.previewUrl)
        previewUrls.current.delete(target.previewUrl)
      }

      return previous.filter((_, i) => i !== index)
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (loading) return

    setError('')

    if (!user?.id) {
      setError('กรุณาเข้าสู่ระบบก่อนลงขายสินค้า')
      return
    }

    if (!title.trim()) {
      setError('กรุณากรอกชื่อสินค้า')
      return
    }

    if (!category) {
      setError('กรุณาเลือกหมวดหมู่สินค้า')
      return
    }

    if (price === '' || !Number.isFinite(Number(price)) || Number(price) < 0) {
      setError('กรุณากรอกราคาที่ถูกต้อง')
      return
    }

    setLoading(true)
    const uploadedPaths = []

    try {
      for (const image of images) {
        const file = image.file
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const path = `${user.id}/${crypto.randomUUID()}-${safeName}`

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(path, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type
          })

        if (uploadError) throw uploadError

        uploadedPaths.push(path)
      }

      const { data, error: insertError } = await supabase
        .from('products')
        .insert({
          user_id: user.id,
          title: title.trim(),
          description: description.trim(),
          price: Number(price),
          category,
          item_condition: condition,
          phone: phone.trim() || null,
          contact_info: contactInfo.trim() || null,
          image_url: uploadedPaths[0] || null,
          image_urls: uploadedPaths,
          status: 'available'
        })
        .select()
        .single()

      if (insertError) throw insertError

      showToast?.(
  'success',
  'ลงประกาศขายสินค้าสำเร็จแล้ว! 🎉',
  'สินค้าของคุณพร้อมแสดงบน SECOND CHANCE แล้ว'
)

onSuccess?.(data)

    } catch (err) {
      console.error('Sell product error:', err)

      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from('product-images')
          .remove(uploadedPaths)

        if (cleanupError) {
          console.error('Image cleanup error:', cleanupError)
        }
      }

      setError(err.message || 'ลงขายสินค้าไม่สำเร็จ กรุณาลองใหม่')

    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="sell-page">
      <div className="sell-container">

        <button type="button" onClick={onCancel} className="sell-back">
          <ArrowLeft size={18} />
          กลับหน้าหลัก
        </button>

        <div className="sell-heading">
          <span>SECOND CHANCE MARKETPLACE</span>
          <h1>ลงประกาศขายสินค้า</h1>
          <p>ส่งต่อสิ่งของดี ๆ ให้กับเพื่อนนักศึกษา</p>
        </div>

        <form onSubmit={handleSubmit} className="sell-form">

          <section className="sell-panel">
            <div className="sell-section-title">
              <ImagePlus size={20} />
              <div>
                <h2>รูปภาพสินค้า</h2>
                <p>เพิ่มรูปภาพได้สูงสุด 5 รูป ขนาดไม่เกิน 5 MB ต่อรูป</p>
              </div>
            </div>

            <div className="sell-image-grid">
              {images.map((image, index) => (
                <div
                  className="sell-image-preview"
                  key={image.previewUrl}
                >
                  <img
                    src={image.previewUrl}
                    alt={`รูปสินค้า ${index + 1}`}
                  />

                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label="ลบรูปภาพ"
                  >
                    <X size={16} />
                  </button>

                  {index === 0 && <span>รูปปก</span>}
                </div>
              ))}

              {images.length < 5 && (
                <label className="sell-upload-box">
                  <Upload size={25} />
                  <span>เพิ่มรูปภาพ</span>
                  <small>{images.length}/5 รูป</small>

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImages}
                    hidden
                  />
                </label>
              )}
            </div>
          </section>

          <section className="sell-panel">
            <div className="sell-section-title">
              <Package size={20} />
              <div>
                <h2>ข้อมูลสินค้า</h2>
                <p>กรอกรายละเอียดสินค้าให้ครบถ้วน</p>
              </div>
            </div>

            <label className="sell-label">ชื่อสินค้า *</label>
            <input
              className="sell-input"
              type="text"
              placeholder="เช่น หนังสือเรียนคอมพิวเตอร์"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              required
            />

            <label className="sell-label">รายละเอียดสินค้า</label>
            <textarea
              className="sell-input sell-textarea"
              placeholder="บอกรายละเอียด ตำหนิ หรือข้อมูลเพิ่มเติมของสินค้า..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              maxLength={2000}
            />

            <div className="sell-two-columns">
              <div>
                <label className="sell-label">
                  <Tag size={15} /> หมวดหมู่ *
                </label>

                <select
                  className="sell-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  <option value="">เลือกหมวดหมู่</option>
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="sell-label">
                  <BadgeCheck size={15} /> สภาพสินค้า *
                </label>

                <select
                  className="sell-input"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                >
                  {conditions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="sell-label">
              ราคาที่ต้องการขาย (บาท) *
            </label>

            <input
              className="sell-input"
              type="number"
              min="0"
              step="0.01"
              placeholder="เช่น 250"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </section>

          <section className="sell-panel">
            <div className="sell-section-title">
              <MessageCircle size={20} />
              <div>
                <h2>ข้อมูลการติดต่อ</h2>
                <p>เพิ่มช่องทางให้ผู้ซื้อสามารถติดต่อคุณได้ (ไม่บังคับ)</p>
              </div>
            </div>

            <label className="sell-label">
              <Phone size={15} /> เบอร์โทรศัพท์
            </label>
            <input
              className="sell-input"
              type="tel"
              placeholder="กรอกเบอร์โทรศัพท์"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={30}
            />

            <label className="sell-label">
              <MessageCircle size={15} /> ช่องทางติดต่อเพิ่มเติม
            </label>
            <textarea
              className="sell-input sell-textarea"
              placeholder="เช่น LINE ID, Facebook, Instagram หรือช่องทางอื่น ๆ"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              rows={3}
              maxLength={1000}
            />

            <p className="mt-2 text-xs text-gray-500">
              สามารถกรอกช่องทางติดต่อได้ตามต้องการ หรือเว้นว่างไว้ก็ได้
            </p>
          </section>

          {error && (
            <div className="sell-error">
              {error}
            </div>
          )}

          <div className="sell-actions">
            <button
              type="button"
              className="sell-cancel"
              onClick={onCancel}
              disabled={loading}
            >
              ยกเลิก
            </button>

            <button
              type="submit"
              className="sell-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle className="animate-spin" size={18} />
                  กำลังลงขาย...
                </>
              ) : (
                <>
                  <Upload size={18} />
                  ลงประกาศขายสินค้า
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </main>
  )
}

export default SellProduct
