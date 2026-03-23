import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/api/supabase'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { ShoppingCart, Trash2, Plus, Minus, MapPin, Phone, User, FileText, ChevronLeft } from 'lucide-react'
import { motion } from 'framer-motion'
import BottomSheet from '@/components/shop/BottomSheet'
import { PLACEHOLDER_PRODUCT_IMAGE } from '@/lib/constants'
import toast from 'react-hot-toast'

const INPUT = "w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"

const DIGITAL = [
  { id: 'payme', label: 'Payme', icon: <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-lg">P</div> },
  { id: 'click', label: 'Click', icon: <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-white font-black text-lg">C</div> },
]

function OrderForm({ cartItems, total, onClose, onSuccess }) {
  const { user } = useAuth()
  const { t } = useLang()
  const [step, setStep] = useState('info')
  const [paymentMethod, setPaymentMethod] = useState('payme')
  const [form, setForm] = useState({ full_name: '', phone: '', address: '', note: '' })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('addresses').select('*')
        .eq('user_id', user.id).order('created_at', { ascending: false })
      return data || []
    },
    enabled: !!user,
  })

  useEffect(() => {
    const defaultAddr = addresses.find(a => a.is_default) || addresses[0]
    if (!defaultAddr) return
    setForm(f => {
      if (f.full_name || f.phone || f.address) return f
      return {
        full_name: defaultAddr.full_name || '',
        phone: defaultAddr.phone || '',
        address: [defaultAddr.region, defaultAddr.district, defaultAddr.address].filter(Boolean).join(', '),
        note: '',
      }
    })
  }, [addresses])

  const goToPayment = () => {
    if (!form.full_name || !form.phone || !form.address) {
      toast.error(t('formFillRequired'))
      return
    }
    setStep('payment')
  }

  const handlePay = async () => {
    setLoading(true)
    try {
      await new Promise(r => setTimeout(r, 1500))
      const { error } = await supabase.from('orders').insert({
        user_id: user.id,
        items: cartItems.map(i => ({
          product_id: i.product_id, product_name: i.product_name,
          image: i.product_image, price: Number(i.price), quantity: Number(i.quantity),
        })),
        total, status: 'pending',
        full_name: form.full_name, phone: form.phone,
        address: form.address, note: form.note || null,
      })
      if (error) throw error
      onSuccess()
    } catch { toast.error(t('error')) }
    finally { setLoading(false) }
  }

  const title = step === 'info' ? t('orderInfo') : t('selectPaymentMethod')

  return (
    <BottomSheet
      open
      onClose={() => { setStep('info'); onClose() }}
      title={title}
      onBack={step === 'payment' ? () => setStep('info') : undefined}
      footer={
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">{t('totalPayment')}:</span>
            <span className="text-base font-extrabold text-primary">{total.toLocaleString()} {t('currency')}</span>
          </div>
          {step === 'info' ? (
            <button onClick={goToPayment}
              className="w-full py-3.5 bg-primary text-white rounded-xl text-sm font-semibold active:scale-[0.98] transition-all">
              {t('goToPayment')}
            </button>
          ) : (
            <button onClick={handlePay} disabled={loading}
              className="w-full py-3.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60">
              {loading ? t('paying') : t('payBtn')}
            </button>
          )}
        </div>
      }
    >
      {step === 'info' ? (
        <div className="space-y-4">
          {[
            { k: 'full_name', label: t('fullName'), icon: User,    ph: 'Karimov Jasur',      type: 'text' },
            { k: 'phone',     label: t('phone'),    icon: Phone,   ph: '+998 90 123 45 67',  type: 'tel'  },
          ].map(({ k, label, icon: Icon, ph, type }) => (
            <div key={k}>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <Icon className="w-3.5 h-3.5" /> {label}
              </label>
              <input value={form[k]} onChange={e => set(k, e.target.value)}
                placeholder={ph} type={type} className={INPUT} />
            </div>
          ))}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> {t('address')}
            </label>
            <textarea rows={2} value={form.address} onChange={e => set('address', e.target.value)}
              placeholder="Toshkent sh., Chilonzor t., Bunyodkor ko'ch."
              className={INPUT + " resize-none"} />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> {t('note')}
            </label>
            <input value={form.note} onChange={e => set('note', e.target.value)}
              placeholder={t('notePlaceholder')} className={INPUT} />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-card rounded-2xl border border-border/60 overflow-hidden divide-y divide-border/40">
            {DIGITAL.map(m => (
              <button key={m.id} type="button" onClick={() => setPaymentMethod(m.id)}
                className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/30 transition-colors">
                {m.icon}
                <span className="flex-1 text-left text-sm font-semibold text-foreground">{m.label}</span>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  paymentMethod === m.id ? 'border-primary bg-primary' : 'border-border'
                }`}>
                  {paymentMethod === m.id && <div className="w-2 h-2 bg-white rounded-full" />}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </BottomSheet>
  )
}

export default function Cart() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t } = useLang()
  const queryClient = useQueryClient()
  const [showOrder, setShowOrder] = useState(false)

  const { data: cartItems = [], isLoading } = useQuery({
    queryKey: ['cartItems', user?.id],
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('cart_items').select('*')
        .eq('user_id', user.id).order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []).map(i => ({ ...i, price: Number(i.price), quantity: Number(i.quantity) }))
    },
    enabled: !!user,
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, quantity }) => {
      const { error } = await supabase.from('cart_items').update({ quantity }).eq('id', id).eq('user_id', user.id)
      if (error) throw error
    },
    onSuccess: () => queryClient.refetchQueries({ queryKey: ['cartItems', user?.id] }),
    onError: () => toast.error(t('error')),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('cart_items').delete().eq('id', id).eq('user_id', user.id)
      if (error) throw error
    },
    onSuccess: () => { toast.success(t('removed')); queryClient.refetchQueries({ queryKey: ['cartItems', user?.id] }) },
    onError: () => toast.error(t('error')),
  })

  const clearCart = async () => {
    await supabase.from('cart_items').delete().eq('user_id', user.id)
    queryClient.refetchQueries({ queryKey: ['cartItems', user?.id] })
  }

  const total = cartItems.reduce((s, i) => s + i.price * i.quantity, 0)

  const handleOrderSuccess = async () => {
    await clearCart()
    setShowOrder(false)
    toast.success(t('orderSuccess'))
    queryClient.invalidateQueries({ queryKey: ['orders', user?.id] })
  }

  return (
    <>
      <div>
        <div className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border/50 px-5 py-4 flex items-center gap-3">
          <button onClick={() => navigate('/shop')} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0" aria-label="Shop">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xl font-extrabold text-foreground">{t('cartTitle')}</span>
        </div>

        {isLoading ? (
          <div className="px-5 pt-4 space-y-3">
            {[...Array(3)].map((_, i) => <div key={i} className="bg-muted rounded-2xl h-24 animate-pulse" />)}
          </div>
        ) : cartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-5">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <ShoppingCart className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-base font-semibold text-foreground mb-1">{t('cartEmpty')}</p>
            <p className="text-sm text-muted-foreground text-center">{t('cartEmptyDesc')}</p>
          </div>
        ) : (
          <div className="px-5 pt-4 pb-36 space-y-3">
            {cartItems.map((item, i) => (
              <motion.div key={item.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className="flex items-center gap-3 p-4 bg-card rounded-2xl border border-border/60"
              >
                <img src={item.product_image || PLACEHOLDER_PRODUCT_IMAGE} alt={item.product_name}
                  className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                  onError={e => { e.target.src = PLACEHOLDER_PRODUCT_IMAGE }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{item.product_name}</p>
                  <p className="text-sm text-primary font-bold mt-0.5">
                    {(item.price * item.quantity).toLocaleString()} {t('currency')}
                  </p>
                  <p className="text-xs text-muted-foreground">{item.price.toLocaleString()} × {item.quantity}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => item.quantity > 1
                      ? updateMutation.mutate({ id: item.id, quantity: item.quantity - 1 })
                      : deleteMutation.mutate(item.id)}
                      className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-bold w-5 text-center">{item.quantity}</span>
                    <button onClick={() => updateMutation.mutate({ id: item.id, quantity: item.quantity + 1 })}
                      className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <button onClick={() => deleteMutation.mutate(item.id)}
                  className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
                  <Trash2 className="w-4 h-4 text-destructive" />
                </button>
              </motion.div>
            ))}

            <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-md px-5 z-30">
              <div className="bg-card border border-border rounded-2xl p-4 shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-muted-foreground">{t('total')} ({cartItems.length}):</span>
                  <span className="text-lg font-bold text-foreground">{total.toLocaleString()} {t('currency')}</span>
                </div>
                <button onClick={() => setShowOrder(true)}
                  className="w-full py-3 bg-primary text-white rounded-xl text-sm font-semibold active:scale-[0.98] transition-all">
                  {t('orderBtn')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showOrder && (
        <OrderForm cartItems={cartItems} total={total}
          onClose={() => setShowOrder(false)} onSuccess={handleOrderSuccess} />
      )}
    </>
  )
}
