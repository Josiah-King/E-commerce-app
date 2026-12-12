import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { auth } from '@/auth'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

// PATCH — rename a location (owner only)
export async function PATCH(request, { params }) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'OWNER') {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 401 }
      )
    }

    const { id } = await params
    const { name } = await request.json()

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      )
    }

    const location = await prisma.location.update({
      where: { id },
      data: { name: name.trim() },
    })

    return NextResponse.json({ message: 'Location updated', location })
  } catch (error) {
    console.error('Location update error:', error)
    return NextResponse.json(
      { error: 'Failed to update location' },
      { status: 500 }
    )
  }
}

// DELETE — remove a location (owner only), but only if it's safe to do so
export async function DELETE(request, { params }) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'OWNER') {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 401 }
      )
    }

    const { id } = await params

    // Block deletion if it still has children (a sub-zone or hostel under it)
    const childCount = await prisma.location.count({
      where: { parentId: id },
    })
    if (childCount > 0) {
      return NextResponse.json(
        {
          error:
            'This location still has sub-locations under it. Remove those first.',
        },
        { status: 400 }
      )
    }

    await prisma.location.delete({ where: { id } })

    return NextResponse.json({ message: 'Location deleted' })
  } catch (error) {
    console.error('Location delete error:', error)
    return NextResponse.json(
      { error: 'Failed to delete location' },
      { status: 500 }
    )
  }
}
