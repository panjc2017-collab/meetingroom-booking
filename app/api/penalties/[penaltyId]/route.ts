import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// PATCH /api/penalties/[penaltyId] - C_ADMIN 解除惩罚
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ penaltyId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  // 只有C公司管理员可以解除惩罚
  if (session.user.role !== 'C_ADMIN') {
    return NextResponse.json({ error: '只有C公司管理员可以解除惩罚' }, { status: 403 })
  }

  const { penaltyId } = await params
  const body = await request.json()
  const { liftReason } = body

  if (!liftReason || liftReason.trim() === '') {
    return NextResponse.json({ error: '解除惩罚必须填写原因' }, { status: 400 })
  }

  const penalty = await prisma.penalty.findUnique({
    where: { id: penaltyId },
    include: {
      user: { select: { id: true, name: true } },
    },
  })

  if (!penalty) {
    return NextResponse.json({ error: '惩罚记录不存在' }, { status: 404 })
  }

  if (penalty.status !== 'ACTIVE') {
    return NextResponse.json({ error: '该惩罚已解除或已过期' }, { status: 400 })
  }

  const now = new Date()

  const updated = await prisma.penalty.update({
    where: { id: penaltyId },
    data: {
      status: 'LIFTED',
      liftedAt: now,
      liftedById: session.user.id,
      liftReason,
    },
  })

  return NextResponse.json(updated)
}
