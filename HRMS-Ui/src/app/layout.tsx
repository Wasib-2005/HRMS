import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
})

export const metadata: Metadata = {
  title: 'EuITSols',
  description: 'An IT Solutions',
  icons: {
    icon: '/logo.svg'
  }
}

export default function RootLayout ({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang='en'
      suppressHydrationWarning
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('hrms_theme');var r=document.documentElement;if(t==='light'){r.classList.remove('dark');}else if(t==='system'){r.classList.toggle('dark',window.matchMedia('(prefers-color-scheme: dark)').matches);}else{r.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className='min-h-full flex flex-col bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100'>
        <div className='flex-1'>{children}</div>
      </body>
    </html>
  )
}
