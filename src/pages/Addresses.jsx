import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/api/supabase'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { motion } from 'framer-motion'
import { MapPin, Plus, Trash2, Star, ChevronLeft, Pencil } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import BottomSheet from '@/components/shop/BottomSheet'
import toast from 'react-hot-toast'

const REGIONS = [
  "Toshkent shahri","Toshkent viloyati","Samarqand","Buxoro",
  "Farg'ona","Andijon","Namangan","Qashqadaryo","Surxondaryo",
  "Xorazm","Navoiy","Jizzax","Sirdaryo","Qoraqalpog'iston"
]

const INPUT = "w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"

const TITLE_LABELS = { home: 'addressHome', work: 'addressWork', other: 'addressOther', Uy: 'addressHome', Ish: 'addressWork', Boshqa: 'addressOther' }
const ADDRESS_TYPES = [
  { id: 'home', labelKey: 'addressHome' },
  { id: 'work', labelKey: 'addressWork' },
  { id: 'other', labelKey: 'addressOther' },
]

function AddressForm({ onClose, onSaved, t, address }) {
  const { user } = useAuth()
  const isEdit = !!address
  const titleToId = (t) => {
    if (!t) return 'home'
    const v = (t || '').toLowerCase()
    if (['uy', 'home', 'дом', 'dom'].includes(v)) return 'home'
    if (['ish', 'work', 'работа', 'рабочий'].includes(v)) return 'work'
    return 'other'
  }
  const [f, setF] = useState(() => address ? {
    title: titleToId(address.title) || 'home',
    full_name: address.full_name || '',
    phone: address.phone || '',
    region: address.region || '',
    district: address.district || '',
    address: address.address || '',
    is_default: !!address.is_default,
  } : { title: 'home', full_name: '', phone: '', region: '', district: '', address: '', is_default: false })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))

  const handleSave = async () => {
    if (!f.full_name.trim()) { toast.error(t('nameRequired')); return }
    if (!f.phone.trim())     { toast.error(t('phoneRequired')); return }
    if (!f.region)           { toast.error(t('regionRequired')); return }
    if (!f.district.trim())  { toast.error(t('districtRequired')); return }
    if (!f.address.trim())   { toast.error(t('addressRequired')); return }
    setLoading(true)
    try {
      const { is_default, ...addrData } = f
      let savedId = address?.id
      if (isEdit) {
        const { error } = await supabase.from('addresses').update(addrData).eq('id', address.id).eq('user_id', user.id)
        if (error) throw error
      } else {
        const { data: inserted, error } = await supabase.from('addresses').insert({ ...addrData, user_id: user.id }).select('id').single()
        if (error) throw error
        savedId = inserted?.id
      }
      if (is_default && savedId) {
        await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id)
        await supabase.from('addresses').update({ is_default: true }).eq('id', savedId)
      }
      toast.success(t('addressSaved'))
      onSaved()
    } catch { toast.error(t('error')) }
    finally { setLoading(false) }
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={isEdit ? t('editAddress') : t('newAddress')}
      footer={
        <button
          onClick={handleSave}
          disabled={loading}
          className="w-full py-3.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60"
        >
          {loading ? t('saving') : t('save')}
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-2">
          {ADDRESS_TYPES.map(({ id, labelKey }) => (
            <button key={id} type="button" onClick={() => set('title', id)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                f.title === id ? 'bg-primary text-white border-primary' : 'bg-muted text-muted-foreground border-border'
              }`}
            >{t(labelKey)}</button>
          ))}
        </div>

        {[
          { k: 'full_name', label: t('fullName'),     ph: 'Karimov Jasur', type: 'text' },
          { k: 'phone',     label: t('phone'),        ph: '+998 90 123 45 67', type: 'tel'  },
          { k: 'district',  label: t('district'),     ph: 'Chilonzor tumani', type: 'text' },
          { k: 'address',   label: t('streetAddress'), ph: "Bunyodkor ko'ch. 12-uy, 34-xon", type: 'text' },
        ].map(({ k, label, ph, type }) => (
          <div key={k}>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">{label}</label>
            <input required value={f[k]} onChange={e => set(k, e.target.value)}
              placeholder={ph} type={type} className={INPUT} />
          </div>
        ))}

        <div>
          <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">{t('region')}</label>
          <select required value={f.region} onChange={e => set('region', e.target.value)}
            className={INPUT}>
            <option value="">{t('selectOption')}</option>
            {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <label className="flex items-center gap-3 py-2 cursor-pointer">
          <input type="checkbox" checked={f.is_default} onChange={e => set('is_default', e.target.checked)}
            className="w-4 h-4 rounded border-border text-primary focus:ring-primary/50" />
          <span className="text-sm font-medium text-foreground">{t('setAsDefault')}</span>
        </label>
      </div>
    </BottomSheet>
  )
}

export default function Addresses() {
  const { user } = useAuth()
  const { t } = useLang()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [showForm, setShowForm] = useState(false)
  const [editingAddress, setEditingAddress] = useState(null)

  const { data: addresses = [], isLoading } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('addresses').select('*')
        .eq('user_id', user.id).order('created_at', { ascending: false })
      return data || []
    },
    enabled: !!user,
  })

  const deleteMutation = useMutation({
    mutationFn: async (id) => { await supabase.from('addresses').delete().eq('id', id) },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] }); toast.success(t('removed')) },
  })

  const defaultMutation = useMutation({
    mutationFn: async (id) => {
      await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id)
      await supabase.from('addresses').update({ is_default: true }).eq('id', id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] })
      toast.success(t('defaultSetSuccess'))
    },
  })

  return (
    <>
      <div>
        <div className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border/50 px-5 py-4 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-lg font-extrabold flex-1">{t('addressesTitle')}</span>
          <button onClick={() => { setEditingAddress(null); setShowForm(true) }} className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <Plus className="w-4 h-4 text-white" />
          </button>
        </div>

        <div className="px-5 pt-4 pb-6 space-y-3">
          {isLoading ? [...Array(2)].map((_, i) => <div key={i} className="bg-muted rounded-2xl h-24 animate-pulse" />) :
           addresses.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-3">
                <MapPin className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="text-sm font-semibold text-foreground mb-1">{t('noAddresses')}</p>
              <p className="text-xs text-muted-foreground mb-4">{t('noAddressesDesc')}</p>
              <button onClick={() => { setEditingAddress(null); setShowForm(true) }} className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold">
                {t('addAddressBtn')}
              </button>
            </div>
          ) : addresses.map((addr, i) => (
            <motion.div key={addr.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className={`bg-card rounded-2xl border p-4 ${addr.is_default ? 'border-primary/40' : 'border-border/60'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${addr.is_default ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                    {t(TITLE_LABELS[addr.title] || 'addressOther')}
                  </span>
                  {addr.is_default && <span className="text-xs text-primary font-semibold">{t('defaultAddress')}</span>}
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => setEditingAddress(addr)}
                    className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center"
                    aria-label={t('editAddress')}>
                    <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                  {!addr.is_default && (
                    <button onClick={() => defaultMutation.mutate(addr.id)}
                      className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center"
                      title={t('makeDefault')}
                      aria-label={t('makeDefault')}>
                      <Star className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  )}
                  <button onClick={() => deleteMutation.mutate(addr.id)}
                    className="w-7 h-7 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </button>
                </div>
              </div>
              <div className="mt-2 space-y-0.5">
                <p className="text-sm font-semibold text-foreground">{addr.full_name}</p>
                <p className="text-xs text-muted-foreground">{addr.phone}</p>
                <p className="text-xs text-muted-foreground">{addr.region}, {addr.district}</p>
                <p className="text-xs text-muted-foreground">{addr.address}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {(showForm || editingAddress) && (
        <AddressForm
          t={t}
          address={editingAddress}
          onClose={() => {
            setShowForm(false)
            setEditingAddress(null)
          }}
          onSaved={() => {
            setShowForm(false)
            setEditingAddress(null)
            queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] })
          }}
        />
      )}
    </>
  )
}
