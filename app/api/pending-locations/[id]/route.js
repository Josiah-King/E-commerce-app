import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { auth } from '@/auth'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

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
    const body = await request.json()

    const pending = await prisma.pendingLocation.findUnique({
      where: { id },
    })
    if (!pending) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      )
    }

    if (body.action === 'dismiss') {
      await prisma.pendingLocation.update({
        where: { id },
        data: { reviewed: true },
      })
      return NextResponse.json({ message: 'Dismissed' })
    }

    if (body.action === 'approve') {
      const { name, parentId } = body

      if (!name || !name.trim()) {
        return NextResponse.json(
          { error: 'Name is required' },
          { status: 400 }
        )
      }

      // Determine the level the same way the main locations route does —
      // no parent means this becomes a zone (level 1), otherwise one
      // deeper than whatever parent was chosen or inherited
      let level = 1
      const effectiveParentId = parentId || pending.parentId || null

      if (effectiveParentId) {
        const parent = await prisma.location.findUnique({
          where: { id: effectiveParentId },
        })
        if (!parent) {
          return NextResponse.json(
            { error: 'Selected parent location not found' },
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
          parentId: effectiveParentId,
        },
      })

      await prisma.pendingLocation.update({
        where: { id },
        data: { reviewed: true },
      })

      return NextResponse.json(
        { message: 'Location added', location },
        { status: 201 }
      )
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Pending location review error:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}
