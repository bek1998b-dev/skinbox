import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/api/supabase'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { useNavigate } from 'react-router-dom'
import { Heart, ShoppingCart, Star, ChevronLeft } from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { PLACEHOLDER_PRODUCT_IMAGE } from '@/lib/constants'

export default function Favorites() {
  const { user } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: favorites = [], isLoading: favLoading } = useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('favorites').select('product_id').eq('user_id', user.id)
      return data || []
    },
    enabled: !!user,
  })

  const { data: allProducts = [], isLoading: prodLoading } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const { data } = await supabase.from('products').select('*')
      return data || []
    },
  })

  const isLoading      = favLoading || prodLoading
  const favoriteIds    = favorites.map(f => f.product_id)
  const favProducts    = allProducts.filter(p => favoriteIds.includes(p.id))
  const favProductIds  = favProducts.map(p => p.id)

  const { data: reviewData = [] } = useQuery({
    queryKey: ['reviews', 'averages', [...favProductIds].sort().join(',')],
    queryFn: async () => {
      if (!favProductIds.length) return []
      const { data } = await supabase
        .from('reviews')
        .select('product_id, rating')
        .in('product_id', favProductIds)
      return data || []
    },
    enabled: !!favProductIds.length,
  })
  const ratingByProduct = {}
  reviewData.forEach(r => {
    if (!ratingByProduct[r.product_id]) ratingByProduct[r.product_id] = { sum: 0, count: 0 }
    ratingByProduct[r.product_id].sum += r.rating
    ratingByProduct[r.product_id].count += 1
  })
  const avgRatingByProduct = Object.fromEntries(
    Object.entries(ratingByProduct).map(([id, { sum, count }]) => [id, (sum / count).toFixed(1)])
  )

  const removeFavMutation = useMutation({
    mutationFn: async (productId) => {
      const { error } = await supabase.from('favorites')
        .delete().eq('user_id', user.id).eq('product_id', productId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites', user?.id] })
      toast.success(t('removedFromFavorites'))
    },
  })

  const addToCartMutation = useMutation({
    mutationFn: async (product) => {
      const { data: existing } = await supabase.from('cart_items')
        .select('id, quantity').eq('user_id', user.id).eq('product_id', product.id).maybeSingle()
      if (existing) {
        await supabase.from('cart_items').update({ quantity: existing.quantity + 1 }).eq('id', existing.id)
      } else {
        await supabase.from('cart_items').insert({
          user_id: user.id, product_id: product.id,
          product_name: product.name, product_image: product.image_url,
          price: product.price, quantity: 1,
        })
      }
    },
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ['cartItems', user?.id] })
      toast.success(t('addedToCart'))
    },
  })

  return (
    <div>
      <div className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border/50 px-5 py-4 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-foreground truncate">{t('favorites')}</h1>
          <p className="text-sm text-muted-foreground">{favProducts.length} {t('products')}</p>
        </div>
      </div>

      {!isLoading && favProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-5">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <Heart className="w-8 h-8 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">{t('favorites')} — {t('favoritesEmpty')}</p>
          <p className="text-xs text-muted-foreground text-center">
            {t('favoritesEmptyDesc')}
          </p>
        </div>
      ) : (
        <div className="px-5 pt-4 pb-6 grid grid-cols-2 gap-3">
          {isLoading
            ? [...Array(4)].map((_, i) => (
                <div key={i} className="bg-muted rounded-2xl aspect-[3/4] animate-pulse" />
              ))
            : favProducts.map((product, i) => (
                <motion.div key={product.id}
                  initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  className="bg-card rounded-2xl border border-border/60 overflow-hidden"
                >
                  <div className="relative aspect-square bg-muted/30">
                    <img src={product.image_url || PLACEHOLDER_PRODUCT_IMAGE} alt={product.name}
                      className="w-full h-full object-cover"
                      onError={e => { e.target.src = PLACEHOLDER_PRODUCT_IMAGE }} />
                    <button onClick={() => removeFavMutation.mutate(product.id)}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 backdrop-blur flex items-center justify-center shadow-sm">
                      <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                    </button>
                  </div>
                  <div className="p-3">
                    {product.brand && <p className="text-xs text-muted-foreground mb-0.5">{product.brand}</p>}
                    <h3 className="text-sm font-semibold text-foreground leading-tight line-clamp-2">{product.name}</h3>
                    {(() => {
                      const avgRating = avgRatingByProduct[product.id] ?? 0
                      return (
                        <div className="flex items-center gap-1 mt-1">
                          <Star className={`w-3 h-3 ${avgRating > 0 ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/50'}`} />
                          <span className="text-xs text-muted-foreground">{Number(avgRating).toFixed(1)}</span>
                        </div>
                      )
                    })()}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-sm font-bold text-primary">{product.price?.toLocaleString()} {t('currency')}</span>
                      <button onClick={() => addToCartMutation.mutate(product)}
                        disabled={addToCartMutation.isPending}
                        className="w-8 h-8 rounded-full bg-primary flex items-center justify-center disabled:opacity-60">
                        <ShoppingCart className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
          }
        </div>
      )}
    </div>
  )
}
