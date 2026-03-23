import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

export default function Header({ title, subtitle }) {
  const navigate = useNavigate()
  return (
    <div className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border/50 px-5 py-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/shop')} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0" aria-label="Shop">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          {title && <h1 className="text-xl font-bold text-foreground truncate">{title}</h1>}
          {subtitle && <p className="text-sm text-muted-foreground mt-0.5 truncate">{subtitle}</p>}
        </div>
      </div>
    </div>
  )
}
