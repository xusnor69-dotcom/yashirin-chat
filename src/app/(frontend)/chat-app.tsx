'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

type User = { id: string; name: string; handle: string }
type Message = {
  id: string
  senderId: string
  senderName: string
  type: 'text' | 'photo' | 'voice' | 'video'
  text: string
  duration: number
  mediaUrl: string | null
  mimeType: string | null
  createdAt: string
}

const Icon = ({ name, size = 22 }: { name: string; size?: number }) => {
  const paths: Record<string, React.ReactNode> = {
    arrow: <path d="m15 18-6-6 6-6" />,
    camera: <><path d="m16 13 5 3V8l-5 3" /><rect x="3" y="6" width="13" height="12" rx="2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
    pause: <><path d="M9 8v8M15 8v8" /></>,
    play: <path d="m9 7 8 5-8 5Z" />,
    send: <path d="m22 2-7 20-4-9-9-4Z M22 2 11 13" />,
    smile: <><circle cx="12" cy="12" r="9" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></>,
    stop: <rect x="7" y="7" width="10" height="10" rx="2" />,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  return (
    <div className={`${large ? 'h-20 w-20 text-2xl' : 'h-11 w-11 text-sm'} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-300 via-fuchsia-400 to-indigo-500 font-semibold text-white shadow-[0_8px_30px_rgba(213,91,142,.24)]`}>
      {name.slice(0, 1)}
    </div>
  )
}

export function ChatApp() {
  const [stage, setStage] = useState<'password' | 'profile' | 'chat'>('password')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [other, setOther] = useState<{ name: string; lastActive: string | null }>({ name: 'Kumushbibi', lastActive: null })
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [playing, setPlaying] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const photoRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLInputElement>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/chat/session').then((res) => res.json()).then((data) => {
      if (data.user) {
        setUser(data.user)
        setStage('chat')
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (stage !== 'chat') return
    const load = () => fetch('/api/chat/messages', { cache: 'no-store' }).then((res) => res.ok ? res.json() : null).then((data) => {
      if (data) {
        setMessages(data.messages)
        setOther(data.other)
      }
    }).catch(() => {})
    load()
    const timer = window.setInterval(load, 3500)
    return () => window.clearInterval(timer)
  }, [stage])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!recording) return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [recording])

  const chooseProfile = async (profile: 'xusnor' | 'kumushbibi') => {
    setError('')
    const response = await fetch('/api/chat/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, password: '54321' }),
    })
    const data = await response.json()
    if (!response.ok) return setError(data.error)
    setUser(data.user)
    setOther({ name: profile === 'xusnor' ? 'Kumushbibi' : 'Xusnor', lastActive: null })
    setStage('chat')
  }

  const send = async (type: Message['type'], file?: File, duration = 0) => {
    if (type === 'text' && !text.trim()) return
    setSending(true)
    const form = new FormData()
    form.set('type', type)
    form.set('text', text)
    form.set('duration', String(duration))
    if (file) form.set('file', file)
    const response = await fetch('/api/chat/messages', { method: 'POST', body: form })
    const data = await response.json()
    if (response.ok) {
      setMessages((items) => [...items, data.message])
      setText('')
      setPreview(null)
    } else {
      setError(data.error ?? 'Xabar yuborilmadi')
    }
    setSending(false)
  }

  const sendPickedFile = (type: 'photo' | 'video', file?: File) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    window.setTimeout(() => send(type, file), 350)
  }

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop()
      setRecording(false)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      chunksRef.current = []
      const recorder = new MediaRecorder(stream)
      recorder.ondataavailable = (event) => chunksRef.current.push(event.data)
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        stream.getTracks().forEach((track) => track.stop())
        send('voice', new File([blob], `ovoz-${Date.now()}.webm`, { type: blob.type }), seconds)
        setSeconds(0)
      }
      recorder.start()
      recorderRef.current = recorder
      setSeconds(0)
      setRecording(true)
    } catch {
      setError('Mikrofonga ruxsat bering')
    }
  }

  if (stage === 'password') {
    return (
      <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#100b17] px-5 text-white">
        <div className="ambient ambient-one" /><div className="ambient ambient-two" />
        <section className="relative z-10 w-full max-w-[420px]">
          <div className="mb-10 text-center">
            <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-[28px] border border-white/10 bg-white/[.06] text-rose-300 shadow-[0_22px_60px_rgba(193,61,121,.2)]"><Icon name="lock" size={32} /></div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.34em] text-rose-300">Faqat ikkimiz uchun</p>
            <h1 className="font-serif text-4xl tracking-tight">Maxfiy Chat</h1>
            <p className="mt-3 text-sm text-white/45">Suhbatingiz xavfsiz va shaxsiy</p>
          </div>
          <form className="glass-card p-5" onSubmit={(event) => {
            event.preventDefault()
            if (password === '54321') { setStage('profile'); setError('') } else setError('Parol noto‘g‘ri. Qayta urinib ko‘ring.')
          }}>
            <label className="mb-2 block text-xs font-medium text-white/55" htmlFor="password">Maxfiy parol</label>
            <div className="relative">
              <input id="password" value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? 'text' : 'password'} inputMode="numeric" autoFocus placeholder="•••••" className="h-14 w-full rounded-2xl border border-white/10 bg-black/20 px-4 pr-12 text-lg tracking-[.35em] outline-none transition focus:border-rose-300/50 focus:ring-4 focus:ring-rose-400/10" />
              <button aria-label="Parolni ko‘rsatish" type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-4 top-4 text-white/40 hover:text-white"><Icon name="eye" /></button>
            </div>
            {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
            <button className="mt-5 h-14 w-full rounded-2xl bg-gradient-to-r from-[#df6f9c] to-[#9b6ed4] font-semibold shadow-[0_14px_35px_rgba(198,82,137,.25)] transition hover:brightness-110 active:scale-[.98]">Kirish</button>
          </form>
          <p className="mt-6 flex items-center justify-center gap-2 text-[11px] text-white/30"><Icon name="lock" size={13} /> Telefon raqami yoki SIM karta kerak emas</p>
        </section>
      </main>
    )
  }

  if (stage === 'profile') {
    return (
      <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#100b17] px-5 text-white">
        <div className="ambient ambient-one" /><div className="ambient ambient-two" />
        <section className="relative z-10 w-full max-w-[680px] text-center">
          <button onClick={() => setStage('password')} className="absolute -top-16 left-0 flex items-center gap-1 text-sm text-white/40 hover:text-white"><Icon name="arrow" /> Orqaga</button>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[.3em] text-rose-300">Xush kelibsiz</p>
          <h1 className="font-serif text-4xl">Siz kimsiz?</h1>
          <p className="mt-3 text-sm text-white/40">Suhbatdagi profilingizni tanlang</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {(['Xusnor', 'Kumushbibi'] as const).map((name, index) => (
              <button key={name} onClick={() => chooseProfile(name.toLowerCase() as 'xusnor' | 'kumushbibi')} className="group glass-card flex items-center gap-5 p-6 text-left transition hover:-translate-y-1 hover:border-rose-300/30 hover:bg-white/[.09]">
                <Avatar name={name} large />
                <span><strong className="block font-serif text-2xl">{name}</strong><span className="mt-1 block text-xs text-white/35">Davom etish uchun bosing</span></span>
                <span className="ml-auto text-white/20 transition group-hover:translate-x-1 group-hover:text-rose-300">→</span>
              </button>
            ))}
          </div>
          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
        </section>
      </main>
    )
  }

  const active = other.lastActive ? Date.now() - new Date(other.lastActive).getTime() < 30000 : false

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0b0810] text-white sm:p-5">
      <section className="flex h-dvh w-full max-w-[820px] flex-col overflow-hidden bg-[#15101c] sm:h-[min(900px,calc(100dvh-40px))] sm:rounded-[32px] sm:border sm:border-white/10 sm:shadow-2xl">
        <header className="flex h-[78px] shrink-0 items-center gap-3 border-b border-white/[.07] bg-[#17121f]/95 px-4 backdrop-blur-xl sm:px-6">
          <Avatar name={other.name} />
          <div className="min-w-0">
            <h1 className="truncate font-serif text-lg">{other.name}</h1>
            <p className={`mt-0.5 flex items-center gap-1.5 text-[11px] ${active ? 'text-emerald-300' : 'text-white/35'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-400 shadow-[0_0_9px_#34d399]' : 'bg-white/25'}`} />
              {active ? 'Onlayn' : other.lastActive ? `Oxirgi faollik ${new Date(other.lastActive).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}` : 'Hozircha oflayn'}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button aria-label="Dumaloq video" onClick={() => videoRef.current?.click()} className="tool-button text-rose-300"><Icon name="camera" /></button>
            <button aria-label="Chiqish" onClick={async () => { await fetch('/api/chat/session', { method: 'DELETE' }); setUser(null); setPassword(''); setStage('password') }} className="rounded-xl px-3 py-2 text-xs text-white/35 hover:bg-white/5 hover:text-white">Chiqish</button>
          </div>
        </header>

        <div className="chat-pattern flex-1 overflow-y-auto px-4 py-6 sm:px-7">
          <div className="mx-auto mb-7 w-fit rounded-full border border-white/[.06] bg-white/[.04] px-4 py-1.5 text-[10px] uppercase tracking-[.18em] text-white/30">Bugun</div>
          {messages.length === 0 && <p className="mx-auto mt-20 max-w-xs text-center text-sm leading-6 text-white/35">Hali xabar yo‘q. Birinchi iliq xabarni siz yuboring.</p>}
          <div className="space-y-3">
            {messages.map((message) => {
              const mine = message.senderId === user?.id
              return (
                <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`message-bubble ${mine ? 'message-mine' : 'message-theirs'} ${message.type === 'video' ? '!rounded-full !p-1' : ''}`}>
                    {message.type === 'text' && <p className="whitespace-pre-wrap text-[14px] leading-[1.55]">{message.text}</p>}
                    {message.type === 'photo' && (
                      <div className="relative h-56 w-56 overflow-hidden rounded-[18px] bg-gradient-to-br from-fuchsia-900 via-rose-700 to-amber-400">
                        {message.mediaUrl ? <Image src={message.mediaUrl} alt="Suhbat rasmi" fill sizes="224px" className="object-cover" /> : <div className="grid h-full place-items-center text-white/70"><Icon name="image" size={42} /></div>}
                      </div>
                    )}
                    {message.type === 'video' && (
                      <div className="relative grid h-44 w-44 place-items-center overflow-hidden rounded-full border-2 border-white/20 bg-[radial-gradient(circle_at_35%_30%,#b9739a,#422741_60%,#15101c)]">
                        {message.mediaUrl && <video className="absolute inset-0 h-full w-full object-cover" src={message.mediaUrl} playsInline />}
                        <button aria-label="Videoni ijro etish" className="relative z-10 grid h-12 w-12 place-items-center rounded-full bg-black/45 pl-0.5 backdrop-blur"><Icon name="play" /></button>
                        <span className="absolute bottom-5 rounded-full bg-black/45 px-2 py-1 text-[10px]">{formatDuration(message.duration || 12)}</span>
                      </div>
                    )}
                    {message.type === 'voice' && (
                      <div className="flex min-w-[220px] items-center gap-3 py-1">
                        <button onClick={() => {
                          if (message.mediaUrl) new Audio(message.mediaUrl).play()
                          setPlaying(playing === message.id ? null : message.id)
                        }} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15">{playing === message.id ? <Icon name="pause" size={18} /> : <Icon name="play" size={18} />}</button>
                        <div className="flex h-8 flex-1 items-center gap-[3px]">{[9, 15, 22, 12, 27, 18, 8, 20, 25, 14, 7, 17, 12, 22, 9].map((height, i) => <span key={i} className="w-[2px] rounded-full bg-current opacity-60" style={{ height }} />)}</div>
                        <span className="text-[10px] opacity-60">{formatDuration(message.duration || 8)}</span>
                      </div>
                    )}
                    {message.type !== 'video' && <div className="mt-1.5 flex items-center justify-end gap-1 text-[9px] opacity-45">{new Date(message.createdAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}{mine && <Icon name="check" size={12} />}</div>}
                  </div>
                </div>
              )
            })}
            <div ref={endRef} />
          </div>
        </div>

        {preview && <div className="border-t border-white/5 bg-[#181220] px-5 py-3"><div className="h-20 w-20 rounded-xl bg-cover bg-center ring-2 ring-rose-300/40" style={{ backgroundImage: `url("${preview}")` }} /></div>}
        <footer className="shrink-0 border-t border-white/[.07] bg-[#17121f] p-3 sm:p-4">
          {recording ? (
            <div className="flex h-14 items-center gap-3 rounded-2xl border border-rose-400/20 bg-rose-400/[.07] px-4">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-400" />
              <span className="w-11 text-sm font-medium">{formatDuration(seconds)}</span>
              <div className="flex flex-1 items-center justify-center gap-1">{[8, 14, 20, 11, 24, 16, 9, 22, 13, 18, 8].map((h, i) => <span key={i} className="wave-bar w-[3px] rounded-full bg-rose-300" style={{ height: h, animationDelay: `${i * 70}ms` }} />)}</div>
              <button onClick={toggleRecording} className="grid h-9 w-9 place-items-center rounded-full bg-rose-400 text-white"><Icon name="stop" size={18} /></button>
            </div>
          ) : (
            <div className="flex items-end gap-2">
              <button aria-label="Rasm yuborish" onClick={() => photoRef.current?.click()} className="tool-button mb-0.5"><Icon name="image" /></button>
              <div className="flex min-h-12 flex-1 items-end rounded-[22px] border border-white/[.08] bg-white/[.05] px-4 py-2.5 focus-within:border-rose-300/30">
                <textarea value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send('text') } }} rows={1} placeholder="Xabar yozing..." className="max-h-28 min-h-6 flex-1 resize-none bg-transparent text-sm leading-6 outline-none placeholder:text-white/25" />
                <button aria-label="Kayfiyat" className="ml-2 text-white/25 hover:text-white/60"><Icon name="smile" size={20} /></button>
              </div>
              {text.trim() ? <button disabled={sending} aria-label="Yuborish" onClick={() => send('text')} className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-rose-400 to-violet-500 shadow-lg disabled:opacity-50"><Icon name="send" size={20} /></button> : <button aria-label="Ovoz yozish" onClick={toggleRecording} className="tool-button mb-0.5 text-rose-300"><Icon name="mic" /></button>}
            </div>
          )}
          {error && <p className="mt-2 text-center text-[11px] text-rose-300">{error}</p>}
          <input ref={photoRef} className="hidden" type="file" accept="image/*" onChange={(event) => sendPickedFile('photo', event.target.files?.[0])} />
          <input ref={videoRef} className="hidden" type="file" accept="video/*" capture="user" onChange={(event) => sendPickedFile('video', event.target.files?.[0])} />
        </footer>
      </section>
    </main>
  )
}
