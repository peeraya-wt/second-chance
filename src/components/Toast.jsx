
import { useEffect } from 'react'
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Info,
  X
} from 'lucide-react'

function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return

    const timer = setTimeout(() => {
      onClose()
    }, 3000)

    return () => clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null

  const styles = {
    success: {
      icon: CheckCircle2,
      color: 'text-green-600',
      bg: 'bg-green-50',
      border: 'border-green-200'
    },
    error: {
      icon: XCircle,
      color: 'text-red-600',
      bg: 'bg-red-50',
      border: 'border-red-200'
    },
    warning: {
      icon: AlertCircle,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-200'
    },
    info: {
      icon: Info,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-200'
    }
  }

  const style = styles[toast.type] || styles.info
  const Icon = style.icon

  return (
    <div className="fixed right-5 top-5 z-[100] w-[calc(100%-2.5rem)] max-w-sm animate-in slide-in-from-top-3 fade-in duration-300">
      <div className={`flex items-start gap-3 rounded-2xl border ${style.border} ${style.bg} p-4 shadow-lg`}>
        <Icon size={23} className={`mt-0.5 shrink-0 ${style.color}`} />

        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[#49392E]">
            {toast.title}
          </p>

          {toast.message && (
            <p className="mt-1 text-sm text-[#8B6F55]">
              {toast.message}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="shrink-0 text-[#A18469] transition hover:text-[#49392E]"
          aria-label="ปิดการแจ้งเตือน"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  )
}

export default Toast
