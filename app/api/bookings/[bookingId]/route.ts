import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/bookings/[bookingId] - 获取预约详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  const { bookingId } = await params

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      room: true,
      requester: { select: { id: true, name: true, email: true } },
      requesterCompany: { select: { id: true, name: true, role: true } },
      reviewer: { select: { id: true, name: true } },
      auditLogs: {
        include: {
          actor: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      penalties: {
        where: { status: 'ACTIVE' },
      },
    },
  })

  if (!booking) {
    return NextResponse.json({ error: '预约不存在' }, { status: 404 })
  }

  // 权限验证：A公司员工只能看自己的，B/C管理员可以看所有
  if (
    session.user.role === 'STAFF' &&
    booking.requesterId !== session.user.id
  ) {
    return NextResponse.json({ error: '无权查看此预约' }, { status: 403 })
  }

  return NextResponse.json(booking)
}

// PATCH /api/bookings/[bookingId] - 取消预约
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  const { bookingId } = await params
  const body = await request.json()
  const { action, cancelReason } = body

  if (action !== 'cancel') {
    return NextResponse.json({ error: '不支持的操作' }, { status: 400 })
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
  })

  if (!booking) {
    return NextResponse.json({ error: '预约不存在' }, { status: 404 })
  }

  // 只有预约创建者可以取消，且只能取消 PENDING 状态的预约
  if (booking.requesterId !== session.user.id) {
    return NextResponse.json({ error: '只有预约创建者可以取消预约' }, { status: 403 })
  }

  if (!['PENDING', 'APPROVED'].includes(booking.status)) {
    return NextResponse.json({ error: '当前状态无法取消' }, { status: 400 })
  }

  const now = new Date()
  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: 'CANCELLED',
      cancelledAt: now,
      cancelReason: cancelReason || '用户主动取消',
    },
  })

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      bookingId,
      actorId: session.user.id,
      action: 'CANCELLED',
      detail: `${session.user.name} 取消了预约，原因：${cancelReason || '用户主动取消'}`,
    },
  })

  return NextResponse.json(updated)
}
