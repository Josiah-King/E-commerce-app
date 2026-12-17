'use client'

import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'

export default function OwnerNav() {
  const router = useRouter()
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  const tabs = [
    { label: 'Orders', icon: '📋', href: '/dashboard' },
    { label: 'Products', icon: '🍟', href: '/products' },
    { label: 'Analytics', icon: '📊', href: '/analytics' },
    { label: 'Locations', icon: '📍', href: '/locations' },
    { label: 'Location Requests', icon: '📨', href: '/location-requests' },
  ]

  function goTo(href) {
    setIsOpen(false)
    router.push(href)
  }

  return (
    <>
      {/* ── Top Header — mobile only, logo + menu button ── */}
      <header className="md:hidden bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => setIsOpen(true)}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-gray-100 transition shrink-0"
            aria-label="Open menu"
          >
            <span className="text-xl text-gray-700">☰</span>
          </button>
          <span className="text-xl">🍟</span>
          <div>
            <h1 className="text-sm font-bold text-gray-800 leading-tight">
              Fries App
            </h1>
            <p className="text-xs text-gray-400 leading-tight">
              Owner Panel
            </p>
          </div>
        </div>
      </header>

      {/* ── Invisible tap-to-close area — mobile only, no visual dimming ── */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="md:hidden fixed inset-0 z-30"
        />
      )}

      {/* ── Side Panel ──
          Mobile: fixed, slides in/out over the page, hidden by default
          Desktop (md+): always visible, permanently docked on the left */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white z-40 border-r border-gray-100 shadow-xl md:shadow-none flex flex-col transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0`}
      >
        {/* Panel header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className="text-xl">🍟</span>
            <div>
              <p className="text-sm font-bold text-gray-800 leading-tight">
                Fries App
              </p>
              <p className="text-xs text-gray-400 leading-tight">
                Owner Panel
              </p>
            </div>
          </div>
          {/* Close button — mobile only, since desktop panel never closes */}
          <button
            onClick={() => setIsOpen(false)}
            className="md:hidden w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition"
            aria-label="Close menu"
          >
            <span className="text-lg text-gray-400">✕</span>
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.href}
              onClick={() => goTo(tab.href)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                pathname === tab.href
                  ? 'bg-orange-50 text-orange-500'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span className="text-lg">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4 border-t border-gray-100">
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition"
          >
            <span className="text-lg">🚪</span>
            Logout
          </button>
        </div>
      </aside>
    </>
  )
}