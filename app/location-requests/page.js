'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import OwnerNav from '../components/OwnerNav'
import LocationPicker from '../components/LocationPicker'

function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000)
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function LocationRequestsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Per-request UI state: which one is mid-approval, chosen parent, name
  const [approvingId, setApprovingId] = useState(null)
  const [chosenParentId, setChosenParentId] = useState(null)
  const [chosenParentPath, setChosenParentPath] = useState('')
  const [nameDraft, setNameDraft] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
      return
    }
    if (status === 'authenticated' && session?.user?.role !== 'OWNER') {
      router.push('/menu')
    }
  }, [status, session, router])

  async function fetchRequests() {
    try {
      const response = await fetch('/api/pending-locations')
      const data = await response.json()
      if (!response.ok) {
        setError('Failed to load requests')
        return
      }
      setRequests(data.pending)
    } catch (error) {
      setError('Failed to load requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (status !== 'authenticated') return
    if (session?.user?.role !== 'OWNER') return
    fetchRequests()
  }, [status, session])

  function startApprove(request) {
    setApprovingId(request.id)
    setNameDraft(request.description)
    setChosenParentId(null)
    setChosenParentPath('')
  }

  function cancelApprove() {
    setApprovingId(null)
    setNameDraft('')
    setChosenParentId(null)
    setChosenParentPath('')
  }

  async function confirmApprove(request) {
    if (!nameDraft.trim()) return
    setSaving(true)
    try {
      const response = await fetch(`/api/pending-locations/${request.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'approve',
          name: nameDraft,
          parentId: chosenParentId,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        alert(data.error || 'Failed to add location')
        return
      }
      setRequests((prev) => prev.filter((r) => r.id !== request.id))
      cancelApprove()
    } catch (error) {
      alert('Failed to add location')
    } finally {
      setSaving(false)
    }
  }

  async function dismiss(request) {
    if (!confirm('Dismiss this request? It will be removed from the list.'))
      return
    try {
      const response = await fetch(`/api/pending-locations/${request.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'dismiss' }),
      })
      if (!response.ok) {
        alert('Failed to dismiss')
        return
      }
      setRequests((prev) => prev.filter((r) => r.id !== request.id))
    } catch (error) {
      alert('Failed to dismiss')
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-orange-500 font-medium">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <OwnerNav />

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-4 md:ml-64">

        <div>
          <h2 className="text-lg font-bold text-gray-800">Location Requests</h2>
          <p className="text-sm text-gray-400">
            {requests.length} awaiting review
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {requests.length === 0 && !error && (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
            <p className="text-3xl mb-2">📨</p>
            <p className="text-gray-500 text-sm">Nothing to review</p>
            <p className="text-gray-400 text-xs mt-1">
              New location descriptions from students will show up here
            </p>
          </div>
        )}

        <div className="space-y-3">
          {requests.map((request) => {
            const isApproving = approvingId === request.id

            return (
              <div
                key={request.id}
                className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700">
                      🟡 Unreviewed
                    </span>
                    <p className="text-sm text-gray-800 font-medium mt-2">
                      "{request.description}"
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {request.parentId
                        ? 'Submitted under an existing zone/sub-zone'
                        : 'Submitted with no zone selected'}
                      {' · '}
                      {timeAgo(request.createdAt)}
                    </p>
                  </div>
                </div>

                {!isApproving ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => startApprove(request)}
                      className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 rounded-xl text-sm transition"
                    >
                      {request.parentId ? 'Add as Hostel' : 'Add Location'}
                    </button>
                    <button
                      onClick={() => dismiss(request)}
                      className="px-4 py-2 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 font-semibold text-sm transition"
                    >
                      Dismiss
                    </button>
                  </div>
                ) : (
                  <div className="border-t border-gray-100 pt-3 space-y-3">

                    {/* If this request had no parent, let the owner choose one */}
                    {!request.parentId && (
                      <div>
                        <label className="text-xs font-medium text-gray-600 mb-1 block">
                          Where should this go? Leave unselected to add it
                          as a brand new zone.
                        </label>
                        {chosenParentPath ? (
                          <div className="flex items-center justify-between bg-orange-50 border border-orange-100 rounded-lg px-3 py-2">
                            <p className="text-xs text-gray-800">
                              {chosenParentPath}
                            </p>
                            <button
                              onClick={() => {
                                setChosenParentId(null)
                                setChosenParentPath('')
                              }}
                              className="text-xs font-semibold text-orange-500 hover:underline"
                            >
                              Change
                            </button>
                          </div>
                        ) : (
                          <LocationPicker
                            placeholder="Choose a zone or sub-zone (optional)"
                            onSelect={(path, id) => {
                              setChosenParentId(id)
                              setChosenParentPath(path)
                            }}
                          />
                        )}
                      </div>
                    )}

                    <div>
                      <label className="text-xs font-medium text-gray-600 mb-1 block">
                        Name
                      </label>
                      <input
                        type="text"
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-400"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => confirmApprove(request)}
                        disabled={saving}
                        className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 rounded-xl text-sm transition disabled:opacity-50"
                      >
                        {saving ? 'Saving...' : 'Confirm'}
                      </button>
                      <button
                        onClick={cancelApprove}
                        className="px-4 py-2 rounded-xl border border-gray-200 text-gray-500 text-sm hover:bg-gray-50 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

      </main>
    </div>
  )
}
