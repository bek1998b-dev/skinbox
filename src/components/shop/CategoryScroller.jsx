import { useLang } from '@/lib/LangContext'

const CATEGORY_IDS = ['cleansers', 'serums', 'moisturizers', 'toners', 'masks', 'sunscreen']

export default function CategoryScroller({ active, onSelect }) {
  const { t } = useLang()

  return (
    <div className="flex gap-2 px-5 pb-3 overflow-x-auto hide-scrollbar">
      <button
        onClick={() => onSelect(null)}
        className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
          !active ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
        }`}
      >
        {t('allCategories')}
      </button>
      {CATEGORY_IDS.map(id => (
        <button
          key={id}
          onClick={() => onSelect(active === id ? null : id)}
          className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
            active === id ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
          }`}
        >
          {t(id)}
        </button>
      ))}
    </div>
  )
}
