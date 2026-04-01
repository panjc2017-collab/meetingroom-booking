import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/bookings/[bookingId]/reject - B公司管理员驳回预约
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  // 只有B公司管理员可以驳回
  if (session.user.role !== 'B_ADMIN') {
    return NextResponse.json({ error: '只有B公司管理员可以驳回预约' }, { status: 403 })
  }

  const { bookingId } = await params
  const body = await request.json()
  const { reason } = body

  // 驳回必须填写原因
  if (!reason || reason.trim() === '') {
    return NextResponse.json({ error: '驳回必须填写原因' }, { status: 400 })
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
  })

  if (!booking) {
    return NextResponse.json({ error: '预约不存在' }, { status: 404 })
  }

  if (booking.status !== 'PENDING') {
    return NextResponse.json({ error: '只能驳回待审批状态的预约' }, { status: 400 })
  }

  const now = new Date()

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: 'REJECTED',
      reviewerId: session.user.id,
      reviewNote: reason,
      reviewedAt: now,
    },
    include: {
      room: true,
      requester: { select: { id: true, name: true } },
    },
  })

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      bookingId,
      actorId: session.user.id,
      action: 'REJECTED',
      detail: `${session.user.name} 驳回了预约，原因：${reason}`,
    },
  })

  return NextResponse.json(updated)
}
