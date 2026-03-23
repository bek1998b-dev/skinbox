import { useState, useRef, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { supabase } from '@/api/supabase'
import { ShoppingBag, Eye, EyeOff, Mail, Phone, User, ArrowLeft, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

// ── Kirish usulini tanlash ─────────────────────────────────────────
function MethodSelect({ onSelect }) {
  return (
    <div className="space-y-3">
      <button
        onClick={() => onSelect('email')}
        className="w-full flex items-center gap-4 p-4 bg-muted/50 border border-border rounded-2xl hover:border-primary/40 hover:bg-primary/5 transition-all active:scale-[0.98]"
      >
        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
          <Mail className="w-5 h-5 text-blue-600" />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-semibold text-foreground">Email orqali</p>
          <p className="text-xs text-muted-foreground">Gmail, Mail.ru va boshqalar</p>
        </div>
      </button>

      <button
        onClick={() => onSelect('phone')}
        className="w-full flex items-center gap-4 p-4 bg-muted/50 border border-border rounded-2xl hover:border-primary/40 hover:bg-primary/5 transition-all active:scale-[0.98]"
      >
        <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
          <Phone className="w-5 h-5 text-green-600" />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-semibold text-foreground">Telefon raqam orqali</p>
          <p className="text-xs text-muted-foreground">SMS kod bilan kirish</p>
        </div>
      </button>
    </div>
  )
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_MIN = 8
const hasLetter = (s) => /[a-zA-Z]/.test(s)
const hasNumber = (s) => /\d/.test(s)
const isStrongPassword = (s) => s.length >= PASSWORD_MIN && hasLetter(s) && hasNumber(s)

// ── Email forma ────────────────────────────────────────────────────
function EmailForm({ isSignUp, onBack }) {
  const { signIn, signUp } = useAuth()
  const { t } = useLang()
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [fullName, setFullName]   = useState('')
  const [showPass, setShowPass]   = useState(false)
  const [loading, setLoading]     = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const failedAttempts = useRef(0)
  const [lockUntil, setLockUntil] = useState(0)
  const [lockSecs, setLockSecs] = useState(0)
  const isLocked = lockUntil > Date.now()

  useEffect(() => {
    if (!isLocked) return
    const initial = Math.ceil((lockUntil - Date.now()) / 1000)
    setLockSecs(Math.max(0, initial))
    const iv = setInterval(() => {
      const remaining = Math.ceil((lockUntil - Date.now()) / 1000)
      setLockSecs(Math.max(0, remaining))
    }, 500)
    return () => clearInterval(iv)
  }, [lockUntil, isLocked])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail) return
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      toast.error(t('invalidEmail'))
      return
    }
    if (isSignUp) {
      if (!isStrongPassword(password)) {
        toast.error(t('weakPassword'))
        return
      }
    }
    if (isLocked) {
      toast.error(t('tryAgainLater'))
      return
    }
    setLoading(true)
    try {
      if (isSignUp) {
        const { data, error } = await signUp(trimmedEmail, password)
        if (error) throw error
        if (data?.user) {
          await supabase.from('profiles').upsert({
            id:        data.user.id,
            full_name: fullName.trim(),
            updated_at: new Date().toISOString(),
          })
        }
        setEmailSent(true)
      } else {
        const { error } = await signIn(trimmedEmail, password)
        if (error) {
          failedAttempts.current += 1
          if (failedAttempts.current >= 3) {
            setLockUntil(Date.now() + 30_000)
          }
          if (error.message?.includes('Email not confirmed')) {
            toast.error('Email tasdiqlanmagan. Pochtangizni tekshiring.')
            return
          }
          toast.error(t('invalidCredentials'))
          return
        }
        failedAttempts.current = 0
        toast.success('Xush kelibsiz!')
      }
    } catch (err) {
      if (!err.message?.includes('Email not confirmed')) {
        toast.error(err.message || t('error'))
      }
    } finally {
      setLoading(false)
    }
  }

  // Email tasdiqlash ekrani
  if (emailSent) {
    return (
      <div className="text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-base font-extrabold text-foreground mb-2">Email tasdiqlang</h3>
        <p className="text-sm text-muted-foreground mb-1">
          <span className="font-semibold text-foreground">{email}</span> manziliga tasdiqlash xati yuborildi.
        </p>
        <p className="text-xs text-muted-foreground mb-6">Spam papkasini ham tekshiring.</p>
        <button
          onClick={onBack}
          className="w-full py-3 bg-primary text-white rounded-xl text-sm font-semibold"
        >
          Kirishga o'tish
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isSignUp && (
        <div>
          <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" /> Ism Familya
          </label>
          <input
            required
            autoComplete="name"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            placeholder="Karimov Jasur"
            maxLength={100}
            className="w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"
          />
        </div>
      )}

      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
          <Mail className="w-3.5 h-3.5" /> Email
        </label>
        <input
          type="email"
          required
          autoComplete={isSignUp ? 'email' : 'email'}
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="email@example.com"
          maxLength={255}
          className="w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
          {t('password')}
        </label>
        <div className="relative">
          <input
            type={showPass ? 'text' : 'password'}
            required
            minLength={PASSWORD_MIN}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            maxLength={128}
            className="w-full px-4 py-3 pr-11 rounded-xl bg-muted/50 border border-border text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"
          />
          <button type="button" onClick={() => setShowPass(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-label={showPass ? t('hide') : t('show')}
          >
            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {isSignUp && <p className="text-[11px] text-muted-foreground mt-1 px-1">{t('passwordRequirements')}</p>}
      </div>

      <button type="submit" disabled={loading || isLocked}
        className="w-full py-3.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60 active:scale-[0.98] transition-all"
      >
        {isLocked ? `${t('pleaseWait')} (${lockSecs}s)` : loading ? 'Yuklanmoqda...' : isSignUp ? t('signupBtn') : t('loginBtn')}
      </button>
    </form>
  )
}

// ── Telefon forma ─────────────────────────────────────────────────
function PhoneForm({ isSignUp }) {
  const [step, setStep]           = useState('phone') // phone | otp | name
  const [phone, setPhone]         = useState('')
  const [fullName, setFullName]   = useState('')
  const [otp, setOtp]             = useState('')
  const [loading, setLoading]     = useState(false)
  const [countdown, setCountdown] = useState(0)

  const formatPhone = (val) => {
    const d = val.replace(/\D/g, '').slice(0, 12)
    if (d.startsWith('998')) {
      return '+' + d.replace(/(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5').trim()
    }
    return '+' + d
  }

  const startCountdown = () => {
    setCountdown(60)
    const t = setInterval(() => {
      setCountdown(c => { if (c <= 1) { clearInterval(t); return 0 } return c - 1 })
    }, 1000)
  }

  const sendOtp = async () => {
    const clean = phone.replace(/\D/g, '')
    if (clean.length < 12) { toast.error("To'liq telefon raqam kiriting"); return }
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone: '+' + clean })
      if (error) throw error
      setStep('otp')
      startCountdown()
      toast.success('SMS kod yuborildi')
    } catch (err) {
      toast.error(err.message || 'SMS yuborishda xatolik')
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async () => {
    if (otp.length < 6) { toast.error("6 xonali kodni kiriting"); return }
    setLoading(true)
    try {
      const clean = phone.replace(/\D/g, '')
      const { data, error } = await supabase.auth.verifyOtp({
        phone: '+' + clean,
        token: otp,
        type: 'sms',
      })
      if (error) throw error
      // Yangi foydalanuvchi bo'lsa ism so'raymiz
      if (isSignUp && data?.user) {
        setStep('name')
      } else {
        toast.success('Xush kelibsiz!')
      }
    } catch (err) {
      toast.error(err.message?.includes('Token') ? 'Kod noto\'g\'ri yoki muddati o\'tgan' : (err.message || 'Xatolik'))
    } finally {
      setLoading(false)
    }
  }

  const saveName = async () => {
    if (!fullName.trim()) { toast.error('Ism kiritilmagan'); return }
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('profiles').upsert({
          id: user.id,
          full_name: fullName.trim(),
          phone: '+' + phone.replace(/\D/g, ''),
          updated_at: new Date().toISOString(),
        })
      }
      toast.success('Xush kelibsiz!')
    } catch {
      toast.error('Xatolik yuz berdi')
    } finally {
      setLoading(false)
    }
  }

  // Telefon kiritish
  if (step === 'phone') return (
    <div className="space-y-4">
      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
          <Phone className="w-3.5 h-3.5" /> Telefon raqam
        </label>
        <input
          type="tel"
          value={phone}
          onChange={e => setPhone(formatPhone(e.target.value))}
          placeholder="+998 90 123 45 67"
          className="w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all tracking-wider"
        />
        <p className="text-[11px] text-muted-foreground mt-1.5 px-1">
          O'zbekiston raqami: +998 XX XXX XX XX
        </p>
      </div>
      <button onClick={sendOtp} disabled={loading}
        className="w-full py-3.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60"
      >
        {loading ? 'Yuborilmoqda...' : 'SMS kod yuborish'}
      </button>
    </div>
  )

  // OTP kiritish
  if (step === 'otp') return (
    <div className="space-y-4">
      <div className="text-center mb-2">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{phone}</span> raqamiga SMS kod yuborildi
        </p>
      </div>
      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
          SMS kod (6 xona)
        </label>
        <input
          type="number"
          maxLength={6}
          value={otp}
          onChange={e => setOtp(e.target.value.slice(0, 6))}
          placeholder="000000"
          className="w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm text-center text-xl font-bold tracking-[0.5em] outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"
        />
      </div>
      <button onClick={verifyOtp} disabled={loading}
        className="w-full py-3.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60"
      >
        {loading ? 'Tekshirilmoqda...' : 'Tasdiqlash'}
      </button>
      <button
        onClick={() => countdown === 0 && sendOtp()}
        disabled={countdown > 0}
        className="w-full py-2 text-xs text-muted-foreground disabled:opacity-50"
      >
        {countdown > 0 ? `Qayta yuborish (${countdown}s)` : 'Kodni qayta yuborish'}
      </button>
    </div>
  )

  // Ism kiritish
  if (step === 'name') return (
    <div className="space-y-4">
      <div className="text-center mb-2">
        <CheckCircle className="w-10 h-10 text-primary mx-auto mb-2" />
        <p className="text-sm font-semibold text-foreground">Telefon tasdiqlandi!</p>
        <p className="text-xs text-muted-foreground">Ismingizni kiriting</p>
      </div>
      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
          <User className="w-3.5 h-3.5" /> Ism Familya
        </label>
        <input
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          placeholder="Karimov Jasur"
          className="w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"
        />
      </div>
      <button onClick={saveName} disabled={loading}
        className="w-full py-3.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60"
      >
        {loading ? 'Saqlanmoqda...' : 'Boshlash'}
      </button>
    </div>
  )
}

// ── Asosiy Login sahifasi ──────────────────────────────────────────
export default function Login() {
  const { user } = useAuth()
  const [method, setMethod]   = useState(null)   // null | 'email' | 'phone'
  const [isSignUp, setIsSignUp] = useState(false)

  if (user) return <Navigate to="/shop" replace />

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mb-4 shadow-lg shadow-primary/20">
            <ShoppingBag className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground">SkinBox</h1>
          <p className="text-sm text-muted-foreground mt-1">Go'zallik mahsulotlari do'koni</p>
        </div>

        <div className="bg-card rounded-3xl border border-border/60 p-6 shadow-sm">

          {/* Kirish / Ro'yxat tab */}
          <div className="flex bg-muted rounded-xl p-1 mb-5">
            {['Kirish', "Ro'yxatdan o'tish"].map((label, i) => (
              <button key={label}
                onClick={() => { setIsSignUp(i === 1); setMethod(null) }}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isSignUp === (i === 1)
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Usul tanlanmagan */}
          {!method && (
            <>
              <p className="text-sm font-semibold text-foreground mb-3">
                {isSignUp ? "Qanday ro'yxatdan o'tmoqchisiz?" : 'Qanday kirishni tanlang:'}
              </p>
              <MethodSelect onSelect={setMethod} />
            </>
          )}

          {/* Email forma */}
          {method === 'email' && (
            <>
              <button onClick={() => setMethod(null)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4 hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Orqaga
              </button>
              <EmailForm isSignUp={isSignUp} onBack={() => { setMethod(null); setIsSignUp(false) }} />
            </>
          )}

          {/* Telefon forma */}
          {method === 'phone' && (
            <>
              <button onClick={() => setMethod(null)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4 hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Orqaga
              </button>
              <PhoneForm isSignUp={isSignUp} />
              {/* Telefon Auth haqida eslatma */}
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <p className="text-[11px] text-amber-700 leading-relaxed">
                  📱 Telefon orqali kirishni yoqish uchun Supabase dashboard →
                  Authentication → Providers → Phone ni yoqing va SMS provider ulang (Twilio yoki Vonage).
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
