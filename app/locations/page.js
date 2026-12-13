'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import OwnerNav from '../components/OwnerNav'

export default function LocationsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  // The breadcrumb stack — each entry is a Location object we've drilled into
  const [stack, setStack] = useState([])

  // Children of whatever we're currently viewing
  const [children, setChildren] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Add form state
  const [showAddForm, setShowAddForm] = useState(false)
  const [addingAsLevel, setAddingAsLevel] = useState(null) // which level the new item will be
  const [newName, setNewName] = useState('')
  const [saving, setSaving] = useState(false)

  // Edit state
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')

  const currentParent = stack[stack.length - 1] || null
  const currentLevel = currentParent ? currentParent.level + 1 : 1

  // Redirect if not owner
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
      return
    }
    if (status === 'authenticated' && session?.user?.role !== 'OWNER') {
      router.push('/menu')
    }
  }, [status, session, router])

  async function fetchChildren(parentId) {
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
      setChildren(data.locations)
    } catch (error) {
      setError('Failed to load locations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (status !== 'authenticated') return
    if (session?.user?.role !== 'OWNER') return
    fetchChildren(currentParent?.id || null)
  }, [status, session, currentParent])

  function drillInto(location) {
    setStack((prev) => [...prev, location])
    setShowAddForm(false)
  }

  function goToBreadcrumb(index) {
    // index -1 means "Locations" root
    setStack((prev) => prev.slice(0, index + 1))
    setShowAddForm(false)
  }

  function openAddForm(level) {
    setAddingAsLevel(level)
    setNewName('')
    setShowAddForm(true)
  }

  async function handleAdd() {
    if (!newName.trim()) return
    setSaving(true)
    try {
      const response = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          parentId: currentParent?.id || null,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        alert(data.error || 'Failed to add location')
        return
      }
      setChildren((prev) =>
        [...prev, data.location].sort((a, b) => a.name.localeCompare(b.name))
      )
      setShowAddForm(false)
      setNewName('')
    } catch (error) {
      alert('Failed to add location')
    } finally {
      setSaving(false)
    }
  }

  function startEdit(location) {
    setEditingId(location.id)
    setEditName(location.name)
  }

  async function handleEditSave(id) {
    if (!editName.trim()) return
    try {
      const response = await fetch(`/api/locations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName }),
      })
      const data = await response.json()
      if (!response.ok) {
        alert(data.error || 'Failed to update')
        return
      }
      setChildren((prev) =>
        prev
          .map((loc) => (loc.id === id ? data.location : loc))
          .sort((a, b) => a.name.localeCompare(b.name))
      )
      setEditingId(null)
    } catch (error) {
      alert('Failed to update')
    }
  }

  async function handleDelete(location) {
    if (
      !confirm(
        `Delete "${location.name}"? This cannot be undone.`
      )
    )
      return

    try {
      const response = await fetch(`/api/locations/${location.id}`, {
        method: 'DELETE',
      })
      const data = await response.json()
      if (!response.ok) {
        alert(data.error || 'Failed to delete')
        return
      }
      setChildren((prev) => prev.filter((loc) => loc.id !== location.id))
    } catch (error) {
      alert('Failed to delete')
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-orange-500 font-medium">Loading...</p>
      </div>
    )
  }

  const levelLabel = { 1: 'Zone', 2: 'Sub-zone', 3: 'Hostel' }

  return (
    <div className="min-h-screen bg-gray-50">
      <OwnerNav />

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-4 md:ml-64">

        {/* ── Breadcrumbs ── */}
        <div className="flex items-center gap-1 flex-wrap text-sm">
          <button
            onClick={() => goToBreadcrumb(-1)}
            className={`font-medium ${
              stack.length === 0
                ? 'text-gray-800'
                : 'text-orange-500 hover:underline'
            }`}
          >
            Locations
          </button>
          {stack.map((loc, index) => (
            <span key={loc.id} className="flex items-center gap-1">
              <span className="text-gray-300">→</span>
              <button
                onClick={() => goToBreadcrumb(index)}
                className={`font-medium ${
                  index === stack.length - 1
                    ? 'text-gray-800'
                    : 'text-orange-500 hover:underline'
                }`}
              >
                {loc.name}
              </button>
            </span>
          ))}
        </div>

        {/* ── Add Buttons ── */}
        <div className="flex gap-2 flex-wrap">
          {/* Can always add the "next level down" item here */}
          {currentLevel <= 3 && (
            <button
              onClick={() => openAddForm(currentLevel)}
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
            >
              + Add {levelLabel[currentLevel]}
            </button>
          )}
          {/* If we're inside a zone (level 2 contents) and sub-zones are optional,
              allow adding a hostel directly too, skipping sub-zone */}
          {currentLevel === 2 && (
            <button
              onClick={() => openAddForm(3)}
              className="bg-white border border-orange-200 text-orange-500 hover:bg-orange-50 text-sm font-semibold px-4 py-2 rounded-xl transition"
            >
              + Add Hostel directly
            </button>
          )}
        </div>

        {/* ── Add Form ── */}
        {showAddForm && (
          <div className="bg-white rounded-2xl border border-orange-200 p-4 space-y-3">
            <p className="text-sm font-medium text-gray-700">
              New {levelLabel[addingAsLevel]} name
            </p>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={
                addingAsLevel === 1
                  ? 'e.g. Main Gate Area'
                  : addingAsLevel === 2
                  ? 'e.g. Behind Equity Bank'
                  : 'e.g. Blue Gate Hostel'
              }
              autoFocus
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            <div className="flex gap-2">
              <button
                onClick={handleAdd}
                disabled={saving}
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 rounded-xl text-sm transition disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-500 text-sm hover:bg-gray-50 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* ── List ── */}
        {loading ? (
          <p className="text-gray-400 text-sm text-center py-8">Loading...</p>
        ) : children.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
            <p className="text-3xl mb-2">📍</p>
            <p className="text-gray-500 text-sm">
              No {levelLabel[currentLevel]?.toLowerCase()}s yet
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {children.map((location) => (
              <div
                key={location.id}
                className="bg-white rounded-xl border border-gray-100 p-3 flex items-center justify-between gap-2"
              >
                {editingId === location.id ? (
                  <>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      autoFocus
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                    <button
                      onClick={() => handleEditSave(location.id)}
                      className="text-xs font-semibold text-green-600 hover:text-green-700 px-2"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="text-xs text-gray-400 hover:text-gray-600 px-2"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() =>
                        location.level < 3
                          ? drillInto(location)
                          : null
                      }
                      className="flex-1 text-left flex items-center gap-2"
                    >
                      <span>
                        {location.level === 1
                          ? '📍'
                          : location.level === 2
                          ? '📂'
                          : '🏠'}
                      </span>
                      <span className="text-sm font-medium text-gray-800">
                        {location.name}
                      </span>
                      {location.level < 3 && (
                        <span className="text-gray-300 text-xs ml-auto">
                          →
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => startEdit(location)}
                      className="text-xs font-medium text-gray-400 hover:text-orange-500 px-2"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(location)}
                      className="text-xs font-medium text-gray-400 hover:text-red-500 px-2"
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

      </main>
    </div>
  )
}
