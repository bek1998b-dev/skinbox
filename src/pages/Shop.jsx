import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '@/api/supabase'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import SearchBar from '@/components/shop/SearchBar'
import CategoryScroller from '@/components/shop/CategoryScroller'
import ProductGrid from '@/components/shop/ProductGrid'

export default function Shop() {
  const { user } = useAuth()
  const { t } = useLang()
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState('')

  // URL dan category o'qish — Categories sahifasidan kelganda ishlaydi
  const categoryFromUrl = searchParams.get('category')
  const [activeCategory, setActiveCategory] = useState(categoryFromUrl || null)

  // URL o'zgarganda (masalan orqaga bosganda) category yangilansin
  useEffect(() => {
    setActiveCategory(categoryFromUrl || null)
  }, [categoryFromUrl])

  // Category o'zgartirilganda URL ni ham yangilash
  const handleCategoryChange = (cat) => {
    setActiveCategory(cat)
    if (cat) {
      setSearchParams({ category: cat })
    } else {
      setSearchParams({})
    }
  }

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

  // Aktiv turkum nomi sarlavhada
  const CATEGORY_LABELS = {
    cleansers:    t('cleansers'),
    serums:       t('serums'),
    moisturizers: t('moisturizers'),
    toners:       t('toners'),
    masks:        t('masks'),
    sunscreen:    t('sunscreen'),
  }
  const pageTitle = activeCategory
    ? CATEGORY_LABELS[activeCategory] || activeCategory
    : t('recommended')

  return (
    <div>
      <SearchBar value={search} onChange={setSearch} />
      <CategoryScroller active={activeCategory} onSelect={handleCategoryChange} />
      <ProductGrid
        products={filtered}
        isLoading={isLoading}
        title={pageTitle}
        favoriteIds={favoriteIds}
      />
    </div>
  )
}
