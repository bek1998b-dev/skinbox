import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Droplets, Pipette, Sparkles, FlaskConical, CircleDot, Sun, ChevronRight } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/api/supabase'
import { useLang } from '@/lib/LangContext'
import Header from '@/components/shop/Header'

const CATEGORY_ICONS = {
  cleansers:    { icon: Droplets,     color: 'bg-blue-50 text-blue-500'    },
  serums:       { icon: Pipette,      color: 'bg-purple-50 text-purple-500' },
  moisturizers: { icon: Sparkles,     color: 'bg-green-50 text-green-500'  },
  toners:       { icon: FlaskConical, color: 'bg-cyan-50 text-cyan-500'    },
  masks:        { icon: CircleDot,    color: 'bg-pink-50 text-pink-500'    },
  sunscreen:    { icon: Sun,          color: 'bg-orange-50 text-orange-500' },
}

const CATEGORY_IDS = ['cleansers', 'serums', 'moisturizers', 'toners', 'masks', 'sunscreen']

export default function Categories() {
  const navigate = useNavigate()
  const { t } = useLang()

  // Har bir turkumdagi mahsulot sonini hisoblash (alohida cache — ['products'] bilan aralashmasin)
  const { data: products = [] } = useQuery({
    queryKey: ['products', 'categoryCounts'],
    queryFn: async () => {
      const { data } = await supabase.from('products').select('id, category')
      return data || []
    },
  })

  const countByCategory = CATEGORY_IDS.reduce((acc, id) => {
    acc[id] = products.filter(p => p.category === id).length
    return acc
  }, {})

  return (
    <div>
      <Header title={t('allCategoriesTitle')} subtitle={t('allCategoriesDesc')} />
      <div className="px-5 pt-4 space-y-3 pb-6">
        {CATEGORY_IDS.map((catId, i) => {
          const { icon: Icon, color } = CATEGORY_ICONS[catId]
          const count = countByCategory[catId] || 0
          const label = t(catId)

          return (
            <motion.div
              key={catId}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: i * 0.06 }}
            >
              <button
                onClick={() => navigate(`/shop?category=${catId}`)}
                className="w-full flex items-center gap-4 p-4 bg-card rounded-2xl border border-border/60 hover:border-primary/30 hover:shadow-sm transition-all duration-200 active:scale-[0.98]"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon className="w-5 h-5" strokeWidth={2} />
                </div>
                <div className="flex-1 text-left">
                  <h3 className="text-sm font-semibold text-foreground">{label}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {count > 0 ? `${count} ${t('products')}` : t('noProductsInCategory')}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
