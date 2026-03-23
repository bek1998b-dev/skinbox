import { motion } from 'framer-motion'
import { Heart, ShoppingCart, Star } from 'lucide-react'
import { PLACEHOLDER_PRODUCT_IMAGE } from '@/lib/constants'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/api/supabase'
import { useAuth } from '@/lib/AuthContext'
import { useNavigate } from 'react-router-dom'
import { useLang } from '@/lib/LangContext'
import toast from 'react-hot-toast'

function ProductCard({ product, favoriteIds, index, avgRating = 0 }) {
  const { user } = useAuth()
  const { t } = useLang()
  const [imgError, setImgError] = useState(false)
  const imgSrc = product.image_url && !imgError ? product.image_url : PLACEHOLDER_PRODUCT_IMAGE
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const isFav = favoriteIds.includes(product.id)

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      const { data: existing } = await supabase
        .from('cart_items').select('id, quantity')
        .eq('user_id', user.id).eq('product_id', product.id).single()
      if (existing) {
        await supabase.from('cart_items')
          .update({ quantity: existing.quantity + 1 }).eq('id', existing.id)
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
    onError: () => toast.error(t('error')),
  })

  const toggleFavMutation = useMutation({
    mutationFn: async () => {
      if (isFav) {
        await supabase.from('favorites').delete()
          .eq('user_id', user.id).eq('product_id', product.id)
      } else {
        await supabase.from('favorites').insert({ user_id: user.id, product_id: product.id })
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favorites', user?.id] }),
    onError: () => toast.error(t('error')),
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
      className="bg-card rounded-2xl border border-border/60 overflow-hidden cursor-pointer"
      onClick={() => navigate(`/product/${product.id}`)}
    >
      {/* Rasm */}
      <div className="relative aspect-square bg-muted/30">
        <img src={imgSrc} alt={product.name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)} />
        {/* Sevimlilar tugmasi */}
        <button
          onClick={e => { e.stopPropagation(); toggleFavMutation.mutate() }}
          disabled={toggleFavMutation.isPending}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 backdrop-blur flex items-center justify-center shadow-sm"
        >
          <Heart className={`w-4 h-4 transition-colors ${isFav ? 'fill-red-500 text-red-500' : 'text-muted-foreground'}`} />
        </button>
      </div>

      {/* Info */}
      <div className="p-3">
        {product.brand && (
          <p className="text-xs text-muted-foreground mb-0.5">{product.brand}</p>
        )}
        <h3 className="text-sm font-semibold text-foreground leading-tight line-clamp-2">
          {product.name}
        </h3>
        <div className="flex items-center gap-1 mt-1">
          <Star className={`w-3 h-3 ${avgRating > 0 ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/50'}`} />
          <span className="text-xs text-muted-foreground">{Number(avgRating).toFixed(1)}</span>
        </div>
        <div className="flex items-center justify-between mt-2">
          <span className="text-sm font-bold text-primary">
            {product.price?.toLocaleString()} {t('currency')}
          </span>
          <button
            onClick={e => { e.stopPropagation(); addToCartMutation.mutate() }}
            disabled={addToCartMutation.isPending}
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center disabled:opacity-60"
          >
            <ShoppingCart className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}

function useReviewAverages(productIds) {
  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', 'averages', [...(productIds || [])].sort().join(',')],
    queryFn: async () => {
      if (!productIds?.length) return []
      const { data } = await supabase
        .from('reviews')
        .select('product_id, rating')
        .in('product_id', productIds)
      return data || []
    },
    enabled: !!productIds?.length,
  })
  const avgByProduct = {}
  reviews.forEach(r => {
    if (!avgByProduct[r.product_id]) avgByProduct[r.product_id] = { sum: 0, count: 0 }
    avgByProduct[r.product_id].sum += r.rating
    avgByProduct[r.product_id].count += 1
  })
  return Object.fromEntries(
    Object.entries(avgByProduct).map(([id, { sum, count }]) => [id, (sum / count).toFixed(1)])
  )
}

export default function ProductGrid({ products = [], isLoading, title, favoriteIds = [] }) {
  const { t: tGrid } = useLang()
  const productIds = products.map(p => p.id)
  const ratingByProduct = useReviewAverages(productIds)
  if (isLoading) {
    return (
      <div className="px-5 pt-2">
        {title && <h2 className="text-base font-bold text-foreground mb-3">{title}</h2>}
        <div className="grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-muted rounded-2xl aspect-[3/4] animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (!products.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-5">
        <ShoppingCart className="w-12 h-12 text-muted-foreground/30 mb-3" />
        <p className="text-sm text-muted-foreground">{tGrid('noProducts')}</p>
      </div>
    )
  }

  return (
    <div className="px-5 pt-2 pb-6">
      {title && <h2 className="text-base font-bold text-foreground mb-3">{title}</h2>}
      <div className="grid grid-cols-2 gap-3">
        {products.map((product, i) => (
          <ProductCard
            key={product.id}
            product={product}
            index={i}
            favoriteIds={favoriteIds}
            avgRating={ratingByProduct[product.id] ?? 0}
          />
        ))}
      </div>
    </div>
  )
}
