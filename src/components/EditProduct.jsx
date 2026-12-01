
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Upload,
  X,
  ImagePlus,
  Tag,
  Package,
  BadgeCheck,
  LoaderCircle,
  Phone,
  MessageCircle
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

function EditProduct({ product, user, onCancel, onSuccess, showToast }) {
  const [title, setTitle] = useState(product.title || '')
  const [description, setDescription] = useState(product.description || '')
  const [price, setPrice] = useState(String(product.price ?? ''))
  const [category, setCategory] = useState(product.category || '')
  const [condition, setCondition] = useState(product.item_condition || 'good')
  const [phone, setPhone] = useState(product.phone || '')
  const [contactInfo, setContactInfo] = useState(product.contact_info || '')

  const [existingImages, setExistingImages] = useState([])
  const [newImages, setNewImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const previewUrls = useRef(new Set())

  // โหลดรูปภาพเดิม
  useEffect(() => {
    let active = true

    const loadImages = async () => {
      const paths = product.image_urls?.length
        ? product.image_urls
        : product.image_url
          ? [product.image_url]
          : []

      const results = await Promise.all(
        paths.map(async (path) => {
          if (path.startsWith('http://') || path.startsWith('https://')) {
            return { path, url: path }
          }

          const { data, error } = await supabase.storage
            .from('product-images')
            .createSignedUrl(path, 3600)

          if (error) {
            console.error(error)
            return { path, url: '' }
          }

          return { path, url: data.signedUrl }
        })
      )

      if (active) setExistingImages(results)
    }

    loadImages()

    return () => {
      active = false
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
      previewUrls.current.clear()
    }
  }, [product])

  const handleImages = (e) => {
    const selected = Array.from(e.target.files || [])
    const remaining = 5 - existingImages.length - newImages.length
    const allowed = selected.slice(0, Math.max(0, remaining))

    const validFiles = allowed.filter(
      (file) =>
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

    const added = validFiles.map((file) => {
      const previewUrl = URL.createObjectURL(file)
      previewUrls.current.add(previewUrl)
      return { file, previewUrl }
    })

    setNewImages((previous) => [...previous, ...added])
    e.target.value = ''
  }

  const removeExistingImage = (index) => {
    setExistingImages((previous) =>
      previous.filter((_, i) => i !== index)
    )
  }

  const removeNewImage = (index) => {
    setNewImages((previous) => {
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

    if (!user?.id || product.user_id !== user.id) {
      setError('คุณไม่มีสิทธิ์แก้ไขสินค้านี้')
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

    if (
      price === '' ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      setError('กรุณากรอกราคาที่ถูกต้อง')
      return
    }

    setLoading(true)

    const uploadedPaths = []
    let databaseUpdated = false

    try {
      // อัปโหลดรูปใหม่
      for (const image of newImages) {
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

      const retainedPaths = existingImages.map((image) => image.path)
      const allPaths = [...retainedPaths, ...uploadedPaths]

      // อัปเดตข้อมูลสินค้า
      const { error: updateError } = await supabase
        .from('products')
        .update({
          title: title.trim(),
          description: description.trim(),
          price: Number(price),
          category,
          item_condition: condition,
          phone: phone.trim() || null,
          contact_info: contactInfo.trim() || null,
          image_url: allPaths[0] || null,
          image_urls: allPaths
        })
        .eq('id', product.id)
        .eq('user_id', user.id)

      if (updateError) throw updateError

      databaseUpdated = true

      // ลบรูปเดิมที่ผู้ใช้เอาออก
      const retainedSet = new Set(retainedPaths)

      const removedPaths = (
        product.image_urls?.length
          ? product.image_urls
          : product.image_url
            ? [product.image_url]
            : []
      ).filter(
        (path) =>
          !retainedSet.has(path) &&
          !path.startsWith('http://') &&
          !path.startsWith('https://')
      )

      let cleanupFailed = false

      if (removedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from('product-images')
          .remove(removedPaths)

        if (cleanupError) {
          console.error(cleanupError)
          cleanupFailed = true
        }
      }

      if (cleanupFailed) {
  showToast?.(
    'warning',
    'บันทึกการแก้ไขแล้ว',
    'แต่ลบรูปภาพเดิมบางรูปไม่สำเร็จ'
  )
} else {
  showToast?.(
    'success',
    'แก้ไขสินค้าสำเร็จแล้ว!',
    'ข้อมูลสินค้าของคุณได้รับการอัปเดตแล้ว'
  )
}

onSuccess?.()

    } catch (err) {
      console.error('Edit product error:', err)

      // หากบันทึกฐานข้อมูลไม่สำเร็จ ให้ลบรูปใหม่ที่อัปโหลดค้างไว้
      if (!databaseUpdated && uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from('product-images')
          .remove(uploadedPaths)

        if (cleanupError) console.error(cleanupError)
      }

      setError(err.message || 'แก้ไขสินค้าไม่สำเร็จ กรุณาลองใหม่')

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
          <h1>แก้ไขประกาศสินค้า</h1>
          <p>ปรับปรุงรายละเอียดสินค้าให้เป็นปัจจุบัน</p>
        </div>

        <form onSubmit={handleSubmit} className="sell-form">

          <section className="sell-panel">
            <div className="sell-section-title">
              <ImagePlus size={20} />
              <div>
                <h2>รูปภาพสินค้า</h2>
                <p>เพิ่มหรือลบรูปภาพได้ สูงสุด 5 รูป</p>
              </div>
            </div>

            <div className="sell-image-grid">

              {existingImages.map((image, index) => (
                <div className="sell-image-preview" key={image.path}>
                  {image.url ? (
                    <img src={image.url} alt="รูปสินค้าเดิม" />
                  ) : (
                    <span>โหลดรูปไม่ได้</span>
                  )}

                  <button
                    type="button"
                    onClick={() => removeExistingImage(index)}
                    aria-label="ลบรูปภาพเดิม"
                  >
                    <X size={16} />
                  </button>

                  {index === 0 && newImages.length === 0 && (
                    <span>รูปปก</span>
                  )}
                </div>
              ))}

              {newImages.map((image, index) => (
                <div className="sell-image-preview" key={image.previewUrl}>
                  <img src={image.previewUrl} alt="รูปใหม่" />

                  <button
                    type="button"
                    onClick={() => removeNewImage(index)}
                    aria-label="ลบรูปภาพใหม่"
                  >
                    <X size={16} />
                  </button>

                  {existingImages.length === 0 && index === 0 && (
                    <span>รูปปก</span>
                  )}
                </div>
              ))}

              {existingImages.length + newImages.length < 5 && (
                <label className="sell-upload-box">
                  <Upload size={25} />
                  <span>เพิ่มรูปภาพ</span>
                  <small>{existingImages.length + newImages.length}/5 รูป</small>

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
                <p>แก้ไขรายละเอียดสินค้าของคุณ</p>
              </div>
            </div>

            <label className="sell-label">ชื่อสินค้า *</label>
            <input
              className="sell-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              required
            />

            <label className="sell-label">รายละเอียดสินค้า</label>
            <textarea
              className="sell-input sell-textarea"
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
                    <option key={item} value={item}>{item}</option>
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

            <label className="sell-label">ราคาที่ต้องการขาย (บาท) *</label>
            <input
              className="sell-input"
              type="number"
              min="0"
              step="0.01"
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
                <p>แก้ไขช่องทางให้ผู้ซื้อสามารถติดต่อคุณได้ (ไม่บังคับ)</p>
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

          {error && <div className="sell-error">{error}</div>}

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
                  กำลังบันทึก...
                </>
              ) : (
                <>
                  <Upload size={18} />
                  บันทึกการแก้ไข
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </main>
  )
}

export default EditProduct
