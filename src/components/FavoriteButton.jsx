
import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { supabase } from '../lib/supabase'

function FavoriteButton({ product, user, onToggle, showToast }) {
  const [isFavorite, setIsFavorite] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    const checkFavorite = async () => {
      if (!user?.id || !product?.id) {
        setLoading(false)
        return
      }

      setLoading(true)

      const { data, error } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', product.id)
        .maybeSingle()

      if (!error && isMounted) {
        setIsFavorite(!!data)
      }

      if (isMounted) {
        setLoading(false)
      }
    }

    checkFavorite()

    return () => {
      isMounted = false
    }
  }, [product?.id, user?.id])

  const toggleFavorite = async (event) => {
    event.stopPropagation()

    if (!user?.id || loading) return

    setLoading(true)

    try {
      if (isFavorite) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', product.id)

        if (error) throw error

        setIsFavorite(false)

        showToast?.(
          'success',
          'นำสินค้าออกจากรายการโปรดแล้ว',
          'อัปเดตรายการโปรดเรียบร้อยแล้ว'
        )

        onToggle?.()
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({
            user_id: user.id,
            product_id: product.id
          })

        if (error) throw error

        setIsFavorite(true)

        showToast?.(
          'success',
          'เพิ่มสินค้าในรายการโปรดแล้ว',
          'บันทึกสินค้าที่คุณสนใจเรียบร้อยแล้ว'
        )
      }
    } catch (error) {
      console.error('Toggle favorite error:', error)

      showToast?.(
        'error',
        'ไม่สามารถอัปเดตรายการโปรดได้',
        error.message || 'กรุณาลองอีกครั้ง'
      )
    } finally {
      setLoading(false)
    }
  }

  if (!user?.id) return null

  return (
    <button
      type="button"
      onClick={toggleFavorite}
      disabled={loading}
      title={isFavorite ? 'นำออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'}
      aria-label={isFavorite ? 'นำออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-110 disabled:opacity-50"
    >
      <Heart
        size={20}
        className={
          isFavorite
            ? 'fill-red-500 text-red-500'
            : 'text-[#8B6F55]'
        }
      />
    </button>
  )
}

export default FavoriteButton
