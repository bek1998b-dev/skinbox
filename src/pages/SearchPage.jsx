import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/api/supabase'
import { useAuth } from '@/lib/AuthContext'
import Header from '@/components/shop/Header'
import { useLang } from '@/lib/LangContext'
import SearchBar from '@/components/shop/SearchBar'
import CategoryScroller from '@/components/shop/CategoryScroller'
import ProductGrid from '@/components/shop/ProductGrid'

export default function SearchPage() {
  const { user } = useAuth()
  const { t } = useLang()
  const [search, setSearch]             = useState('')
  const [activeCategory, setActiveCategory] = useState(null)

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })

  const { data: favorites = [] } = useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('favorites')
        .select('product_id')
        .eq('user_id', user.id)
      return data || []
    },
    enabled: !!user,
  })

  const favoriteIds = favorites.map(f => f.product_id)

  const filtered = products.filter(p => {
    const matchSearch   = !search || p.name?.toLowerCase().includes(search.toLowerCase())
    const matchCategory = !activeCategory || p.category === activeCategory
    return matchSearch && matchCategory
  })

  return (
    <div>
      <Header />
      <SearchBar value={search} onChange={setSearch} />
      <CategoryScroller active={activeCategory} onSelect={setActiveCategory} />
      <ProductGrid
        products={filtered}
        isLoading={isLoading}
        title={t("recommended")}
        favoriteIds={favoriteIds}
      />
    </div>
  )
}
