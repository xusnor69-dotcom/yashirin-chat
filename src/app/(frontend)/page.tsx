import type { Metadata } from 'next'
import { ChatApp } from './chat-app'

export const metadata: Metadata = {
  title: 'Maxfiy Chat',
  description: 'Xusnor va Kumushbibi uchun shaxsiy suhbat',
}

export default function HomePage() {
  return <ChatApp />
}
