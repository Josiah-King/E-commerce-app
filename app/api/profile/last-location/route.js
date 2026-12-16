import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { auth } from '@/auth'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

export async function POST(request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const { lastLocation } = await request.json()
    if (!lastLocation) {
      return NextResponse.json(
        { error: 'Location is required' },
        { status: 400 }
      )
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: { lastLocation },
    })

    return NextResponse.json({ message: 'Saved' })
  } catch (error) {
    console.error('Last location save error:', error)
    return NextResponse.json(
      { error: 'Failed to save location' },
      { status: 500 }
    )
  }
}
