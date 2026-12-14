import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { auth } from '@/auth'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

// POST — any logged-in student can submit a "my location isn't here" request
export async function POST(request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const { description, parentId } = await request.json()

    if (!description || !description.trim()) {
      return NextResponse.json(
        { error: 'Please describe your location' },
        { status: 400 }
      )
    }

    const pending = await prisma.pendingLocation.create({
      data: {
        description: description.trim().slice(0, 200),
        parentId: parentId || null,
      },
    })

    return NextResponse.json(
      { message: 'Submitted', pending },
      { status: 201 }
    )
  } catch (error) {
    console.error('Pending location create error:', error)
    return NextResponse.json(
      { error: 'Failed to submit location' },
      { status: 500 }
    )
  }
}

// GET — owner only, used later for the review screen (Step 5 territory, but
// adding it now keeps this file complete rather than half-built)
export async function GET() {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'OWNER') {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 401 }
      )
    }

    const pending = await prisma.pendingLocation.findMany({
      where: { reviewed: false },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ pending })
  } catch (error) {
    console.error('Pending locations fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch pending locations' },
      { status: 500 }
    )
  }
}
