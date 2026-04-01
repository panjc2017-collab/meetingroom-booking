import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/penalties - 获取惩罚记录
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')

  const where: Record<string, unknown> = {}

  if (status) where.status = status

  // 非C_ADMIN只能看自己的惩罚记录
  if (session.user.role !== 'C_ADMIN') {
    where.userId = session.user.id
  }

  const penalties = await prisma.penalty.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
      company: { select: { id: true, name: true } },
      booking: {
        select: {
          id: true,
          title: true,
          startTime: true,
          endTime: true,
        },
      },
      liftedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(penalties)
}
