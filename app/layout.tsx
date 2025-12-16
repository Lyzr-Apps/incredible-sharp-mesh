import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Lyzr Credit Calculator',
  description: 'Estimate the cost of your AI agent application with our interactive credit calculator',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
