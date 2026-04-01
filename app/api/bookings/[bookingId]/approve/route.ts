import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/bookings/[bookingId]/approve - B公司管理员审批通过
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  // 只有B公司管理员可以审批
  if (session.user.role !== 'B_ADMIN') {
    return NextResponse.json({ error: '只有B公司管理员可以审批预约' }, { status: 403 })
  }

  const { bookingId } = await params

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
  })

  if (!booking) {
    return NextResponse.json({ error: '预约不存在' }, { status: 404 })
  }

  if (booking.status !== 'PENDING') {
    return NextResponse.json({ error: '只能审批待审批状态的预约' }, { status: 400 })
  }

  const now = new Date()

  // 计算签到截止时间（会议开始后30分钟内签到）
  const checkinDeadline = new Date(booking.startTime.getTime() + 30 * 60 * 1000)

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: 'APPROVED',
      reviewerId: session.user.id,
      reviewedAt: now,
      checkinDeadline,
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
      action: 'APPROVED',
      detail: `${session.user.name} 审批通过了预约`,
    },
  })

  return NextResponse.json(updated)
}
