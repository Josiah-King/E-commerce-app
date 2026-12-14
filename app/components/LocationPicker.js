'use client'

import { useState, useEffect } from 'react'

// A reusable zone → sub-zone → hostel picker.
// Calls onSelect(fullPathString, locationId) once a hostel is chosen,
// or onSelect(fullPathString, null) if the student used free text instead.
export default function LocationPicker({ onSelect }) {
  const [stack, setStack] = useState([]) // breadcrumb of chosen Location objects
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showFreeText, setShowFreeText] = useState(false)
  const [freeTextValue, setFreeTextValue] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const currentParent = stack[stack.length - 1] || null

  async function fetchOptions(parentId) {
    setLoading(true)
    setError('')
    try {
      const url = parentId
        ? `/api/locations?parentId=${parentId}`
        : '/api/locations'
      const response = await fetch(url)
      const data = await response.json()
      if (!response.ok) {
        setError('Failed to load locations')
        return
      }
      setOptions(data.locations)
    } catch (error) {
      setError('Failed to load locations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOptions(currentParent?.id || null)
  }, [currentParent])

  function pick(location) {
    if (location.level === 3) {
      // Hostel — this is the final selection
      const path = [...stack, location].map((l) => l.name).join(' → ')
      onSelect(path, location.id)
    } else {
      // Zone or sub-zone — drill deeper
      setStack((prev) => [...prev, location])
      setShowFreeText(false)
    }
  }

  function goBack() {
    setStack((prev) => prev.slice(0, -1))
    setShowFreeText(false)
  }

  async function submitFreeText() {
    if (!freeTextValue.trim()) return
    setSubmitting(true)
    try {
      const response = await fetch('/api/pending-locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: freeTextValue,
          parentId: currentParent?.id || null,
        }),
      })
      if (!response.ok) {
        alert('Failed to submit. Please try again.')
        return
      }
      // Build a readable path, marking this as a new/unreviewed entry
      const prefix = stack.map((l) => l.name).join(' → ')
      const path = prefix
        ? `${prefix} → (New) ${freeTextValue.trim()}`
        : `(New) ${freeTextValue.trim()}`
      onSelect(path, null)
    } catch (error) {
      alert('Failed to submit. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const levelLabel = currentParent
    ? currentParent.level === 1
      ? 'sub-zone or hostel'
      : 'hostel'
    : 'zone'

  return (
    <div className="space-y-3">

      {/* Breadcrumb */}
      {stack.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <button
            onClick={goBack}
            className="text-orange-500 font-medium hover:underline"
          >
            ← Back
          </button>
          <span className="text-gray-400">
            {stack.map((l) => l.name).join(' → ')}
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 text-red-600 px-3 py-2 rounded-lg text-xs">
          {error}
        </div>
      )}

      {/* Options list */}
      {loading ? (
        <p className="text-gray-400 text-sm py-3">Loading...</p>
      ) : (
        <div className="space-y-2">
          {options.map((location) => (
            <button
              key={location.id}
              type="button"
              onClick={() => pick(location)}
              className="w-full flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-800 hover:border-orange-300 hover:bg-orange-50 transition"
            >
              <span className="flex items-center gap-2">
                <span>
                  {location.level === 1
                    ? '📍'
                    : location.level === 2
                    ? '📂'
                    : '🏠'}
                </span>
                {location.name}
              </span>
              {location.level < 3 && (
                <span className="text-gray-300">→</span>
              )}
            </button>
          ))}

          {options.length === 0 && !showFreeText && (
            <p className="text-gray-400 text-sm py-2">
              Nothing listed here yet.
            </p>
          )}
        </div>
      )}

      {/* "Not listed" toggle */}
      {!showFreeText ? (
        <button
          type="button"
          onClick={() => setShowFreeText(true)}
          className="text-sm text-orange-500 font-medium hover:underline"
        >
          My {levelLabel} isn't listed
        </button>
      ) : (
        <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 space-y-2">
          <label className="text-xs font-medium text-gray-600">
            Describe your location — a landmark, gate, or nearby shop helps us
            find you
          </label>
          <input
            type="text"
            value={freeTextValue}
            onChange={(e) => setFreeTextValue(e.target.value)}
            placeholder="e.g. Green gate opposite Total petrol station"
            maxLength={200}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
          <button
            type="button"
            onClick={submitFreeText}
            disabled={submitting}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 rounded-lg text-sm transition disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Use this description'}
          </button>
        </div>
      )}
    </div>
  )
}
