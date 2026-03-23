import { useState } from 'react'
import { ChevronLeft, Bell, Package, Tag, Star, Megaphone } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useLang } from '@/lib/LangContext'

export default function Notifications() {
  const navigate = useNavigate()
  const { t } = useLang()
  const NOTIF_SETTINGS = [
    { id: 'orders',     icon: Package,    label: t('notifOrders'),     desc: t('notifOrdersDesc'),     defaultOn: true  },
    { id: 'promotions', icon: Tag,        label: t('notifPromotions'),  desc: t('notifPromotionsDesc'), defaultOn: true  },
    { id: 'reviews',    icon: Star,       label: t('notifReviews'),    desc: t('notifReviewsDesc'),    defaultOn: false },
    { id: 'news',       icon: Megaphone,  label: t('notifNews'),       desc: t('notifNewsDesc'),       defaultOn: false },
  ]
  const [settings, setSettings] = useState(
    Object.fromEntries(NOTIF_SETTINGS.map(n => [n.id, n.defaultOn]))
  )

  const toggle = (id) => setSettings(p => ({ ...p, [id]: !p[id] }))

  return (
    <div>
      <div className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border/50 px-5 py-4 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-lg font-extrabold flex-1">{t('notifications')}</span>
      </div>

      <div className="px-5 pt-5 pb-6">
        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 mb-5 flex gap-3">
          <Bell className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t('notifIntro')}
          </p>
        </div>

        <div className="bg-card rounded-2xl border border-border/60 overflow-hidden divide-y divide-border/40">
          {NOTIF_SETTINGS.map((n, i) => {
            const Icon = n.icon
            const on = settings[n.id]
            return (
              <motion.div key={n.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 px-4 py-4"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${on ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{n.label}</p>
                  <p className="text-xs text-muted-foreground truncate">{n.desc}</p>
                </div>
                {/* Toggle */}
                <button onClick={() => toggle(n.id)}
                  className={`w-11 h-6 rounded-full transition-all flex-shrink-0 relative ${on ? 'bg-primary' : 'bg-muted'}`}
                >
                  <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${on ? 'left-5' : 'left-0.5'}`} />
                </button>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
