import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/api/supabase'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { LOCALE_MAP } from '@/lib/i18n'
import { PLACEHOLDER_PRODUCT_IMAGE } from '@/lib/constants'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Package, Clock, Truck, CheckCircle, XCircle, ChevronDown, ChevronUp, ChevronLeft } from 'lucide-react'

function StatusStepper({ status, t }) {
  const steps = ['pending', 'confirmed', 'delivering', 'delivered']
  const STATUS = {
    pending:    { label: t('pending'),    icon: Clock         },
    confirmed:  { label: t('confirmed'),  icon: CheckCircle   },
    delivering: { label: t('delivering'), icon: Truck         },
    delivered:  { label: t('delivered'),  icon: CheckCircle   },
    cancelled:  { label: t('cancelled'),  icon: XCircle       },
  }

  if (status === 'cancelled') return (
    <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl">
      <XCircle className="w-4 h-4 text-red-500" />
      <span className="text-xs font-semibold text-red-500">{t('cancelled')}</span>
    </div>
  )

  const currentIdx = steps.indexOf(status)
  return (
    <div className="flex items-center gap-1 mt-3">
      {steps.map((step, i) => {
        const s    = STATUS[step]
        const Icon = s.icon
        const done = i <= currentIdx
        const current = i === currentIdx
        return (
          <div key={step} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${done ? 'bg-primary border-primary' : 'bg-muted border-border'}`}>
                <Icon className={`w-3.5 h-3.5 ${done ? 'text-white' : 'text-muted-foreground'}`} />
              </div>
              <span className={`text-[9px] mt-1 font-medium text-center leading-tight ${current ? 'text-primary' : done ? 'text-foreground' : 'text-muted-foreground'}`}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`h-0.5 flex-1 mb-4 mx-0.5 rounded-full ${i < currentIdx ? 'bg-primary' : 'bg-border'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function OrderCard({ order, index, t, locale }) {
  const [open, setOpen] = useState(false)
  const date = new Date(order.created_at).toLocaleDateString(locale, {
    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  const STATUS_COLORS = {
    pending:    { color: 'text-orange-500', bg: 'bg-orange-50',  border: 'border-orange-200', icon: Clock         },
    confirmed:  { color: 'text-blue-500',   bg: 'bg-blue-50',    border: 'border-blue-200',   icon: CheckCircle   },
    delivering: { color: 'text-purple-500', bg: 'bg-purple-50',  border: 'border-purple-200', icon: Truck         },
    delivered:  { color: 'text-green-600',  bg: 'bg-green-50',   border: 'border-green-200',  icon: CheckCircle   },
    cancelled:  { color: 'text-red-500',    bg: 'bg-red-50',     border: 'border-red-200',    icon: XCircle       },
  }
  const st   = STATUS_COLORS[order.status] || STATUS_COLORS.pending
  const Icon = st.icon

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="bg-card rounded-2xl border border-border/60 overflow-hidden"
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <p className="text-xs text-muted-foreground">{date}</p>
            <p className="text-sm font-bold text-foreground mt-0.5">
              {order.items?.length} {t('products')}
            </p>
          </div>
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${st.bg} ${st.border}`}>
            <Icon className={`w-3.5 h-3.5 ${st.color}`} />
            <span className={`text-[11px] font-semibold ${st.color}`}>
              {STATUS_COLORS[order.status] ? t(order.status) : order.status}
            </span>
          </div>
        </div>
        <StatusStepper status={order.status} t={t} />
      </div>

      <button onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 border-t border-border/50 text-sm hover:bg-muted/30 transition-colors"
      >
        <span className="font-semibold text-foreground">{order.total?.toLocaleString()} {t('currency')}</span>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          {open ? t('close') : t('details')}
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t border-border/40 pt-3">
              <div className="space-y-2">
                {(order.items || []).map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <img src={item.image || PLACEHOLDER_PRODUCT_IMAGE} alt={item.product_name}
                      className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                      onError={e => { e.target.src = PLACEHOLDER_PRODUCT_IMAGE }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{item.product_name}</p>
                      <p className="text-xs text-muted-foreground">{item.quantity} x {Number(item.price)?.toLocaleString()} {t('currency')}</p>
                    </div>
                    <p className="text-xs font-bold text-primary flex-shrink-0">
                      {(Number(item.price) * Number(item.quantity)).toLocaleString()} {t('currency')}
                    </p>
                  </div>
                ))}
              </div>
              <div className="bg-muted/50 rounded-xl p-3 space-y-1">
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{t('recipient')}: </span>{order.full_name}
                </p>
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{t('phone')}: </span>{order.phone}
                </p>
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{t('address')}: </span>{order.address}
                </p>
                {order.note && (
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{t('note')}: </span>{order.note}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function Orders() {
  const { user } = useAuth()
  const { t, lang } = useLang()
  const navigate = useNavigate()
  const locale = LOCALE_MAP[lang] || 'uz-UZ'

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders').select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
    enabled: !!user,
  })

  return (
    <div>
      <div className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border/50 px-5 py-4 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xl font-extrabold tracking-tight text-foreground flex-1">{t('ordersTitle')}</span>
      </div>

      {isLoading ? (
        <div className="px-5 pt-4 space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="bg-muted rounded-2xl h-32 animate-pulse" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-5">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <Package className="w-8 h-8 text-muted-foreground" />
          </div>
          <p className="text-base font-semibold text-foreground mb-1">{t('noOrders')}</p>
          <p className="text-sm text-muted-foreground text-center">{t('noOrdersDesc')}</p>
        </div>
      ) : (
        <div className="px-5 pt-4 pb-6 space-y-3">
          {orders.map((order, i) => (
            <OrderCard key={order.id} order={order} index={i} t={t} locale={locale} />
          ))}
        </div>
      )}
    </div>
  )
}
