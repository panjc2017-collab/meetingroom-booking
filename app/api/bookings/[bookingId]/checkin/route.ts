import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/bookings/[bookingId]/checkin - 签到（STAFF，在签到窗口内）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  if (session.user.role !== 'STAFF') {
    return NextResponse.json({ error: '只有员工可以签到' }, { status: 403 })
  }

  const { bookingId } = await params

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
  })

  if (!booking) {
    return NextResponse.json({ error: '预约不存在' }, { status: 404 })
  }

  // 只有预约创建者可以签到
  if (booking.requesterId !== session.user.id) {
    return NextResponse.json({ error: '只有预约创建者可以签到' }, { status: 403 })
  }

  if (booking.status !== 'APPROVED') {
    return NextResponse.json({ error: '只有已审批通过的预约才能签到' }, { status: 400 })
  }

  if (booking.checkedInAt) {
    return NextResponse.json({ error: '已经签到过了' }, { status: 400 })
  }

  const now = new Date()

  // 验证签到时间窗口：会议开始前15分钟到开始后30分钟
  const checkinWindowStart = new Date(booking.startTime.getTime() - 15 * 60 * 1000)
  const checkinDeadline = booking.checkinDeadline || new Date(booking.startTime.getTime() + 30 * 60 * 1000)

  if (now < checkinWindowStart) {
    return NextResponse.json(
      { error: `签到时间未到，请在 ${checkinWindowStart.toLocaleString('zh-CN')} 之后签到` },
      { status: 400 }
    )
  }

  if (now > checkinDeadline) {
    return NextResponse.json({ error: '已超过签到截止时间' }, { status: 400 })
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      checkedInAt: now,
      status: 'CHECKED_IN',
    },
  })

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      bookingId,
      actorId: session.user.id,
      action: 'CHECKED_IN',
      detail: `${session.user.name} 完成签到`,
    },
  })

  return NextResponse.json(updated)
}
