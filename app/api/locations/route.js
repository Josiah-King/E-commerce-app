import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { auth } from '@/auth'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

// GET — list locations under a given parent (or top-level zones if no parentId)
// Any logged-in user can read this — students need it for checkout
export async function GET(request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const parentId = searchParams.get('parentId')

    const locations = await prisma.location.findMany({
      where: { parentId: parentId || null },
      orderBy: { name: 'asc' },
    })

    return NextResponse.json({ locations })
  } catch (error) {
    console.error('Locations fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch locations' },
      { status: 500 }
    )
  }
}

// POST — create a new zone, sub-zone, or hostel (owner only)
export async function POST(request) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'OWNER') {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 401 }
      )
    }

    const { name, parentId } = await request.json()

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      )
    }

    // Figure out the level based on the parent
    let level = 1
    if (parentId) {
      const parent = await prisma.location.findUnique({
        where: { id: parentId },
      })
      if (!parent) {
        return NextResponse.json(
          { error: 'Parent location not found' },
          { status: 400 }
        )
      }
      if (parent.level >= 3) {
        return NextResponse.json(
          { error: 'Hostels cannot have sub-locations' },
          { status: 400 }
        )
      }
      level = parent.level + 1
    }

    const location = await prisma.location.create({
      data: {
        name: name.trim(),
        level,
        parentId: parentId || null,
      },
    })

    return NextResponse.json(
      { message: 'Location created', location },
      { status: 201 }
    )
  } catch (error) {
    console.error('Location create error:', error)
    return NextResponse.json(
      { error: 'Failed to create location' },
      { status: 500 }
    )
  }
}
