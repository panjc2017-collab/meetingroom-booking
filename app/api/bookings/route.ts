import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getEarliestBookableDate, getLatestBookableDate } from '@/lib/working-days'

// GET /api/bookings - 获取预约列表（按角色过滤）
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = parseInt(searchParams.get('pageSize') || '20')

  // 构建查询条件
  const where: Record<string, unknown> = {}
  if (status) where.status = status

  // A公司员工只能看自己的预约
  if (session.user.role === 'STAFF') {
    where.requesterId = session.user.id
  }

  // B公司管理员可以看所有涉及本公司会议室的预约（即所有预约）
  // C公司管理员可以看所有预约
  // B_ADMIN 和 C_ADMIN 不额外过滤

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        room: { select: { id: true, name: true, capacity: true } },
        requester: { select: { id: true, name: true, email: true } },
        requesterCompany: { select: { id: true, name: true } },
        reviewer: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.booking.count({ where }),
  ])

  return NextResponse.json({ bookings, total, page, pageSize })
}

// POST /api/bookings - 创建预约（仅 STAFF）
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  // 只有A公司员工可以创建预约
  if (session.user.role !== 'STAFF' || session.user.companyRole !== 'COMPANY_A') {
    return NextResponse.json({ error: '只有A公司员工可以创建预约' }, { status: 403 })
  }

  // 检查用户是否有活跃的惩罚限制
  const now = new Date()
  const activePenalty = await prisma.penalty.findFirst({
    where: {
      userId: session.user.id,
      status: 'ACTIVE',
      type: 'NO_SHOW',
      OR: [
        { restrictUntil: null }, // 永久封禁
        { restrictUntil: { gt: now } }, // 未到解禁时间
      ],
    },
  })

  if (activePenalty) {
    const until = activePenalty.restrictUntil
      ? `至 ${activePenalty.restrictUntil.toLocaleDateString('zh-CN')}`
      : '永久'
    return NextResponse.json(
      { error: `您的预约权限已被限制（${until}），原因：${activePenalty.reason}` },
      { status: 403 }
    )
  }

  const body = await request.json()
  const { roomId, title, purpose, attendeeCount, startTime, endTime } = body

  // 基本验证
  if (!roomId || !title || !attendeeCount || !startTime || !endTime) {
    return NextResponse.json({ error: '请填写所有必填字段' }, { status: 400 })
  }

  const start = new Date(startTime)
  const end = new Date(endTime)

  if (start >= end) {
    return NextResponse.json({ error: '结束时间必须晚于开始时间' }, { status: 400 })
  }

  // 验证时间规则：提前7工作日，不超过30天
  const earliest = getEarliestBookableDate()
  const latest = getLatestBookableDate()

  const bookingDate = new Date(start)
  bookingDate.setHours(0, 0, 0, 0)

  if (bookingDate < earliest) {
    return NextResponse.json(
      {
        error: `预约日期必须在 ${earliest.toLocaleDateString('zh-CN')} 之后（提前7个工作日）`,
      },
      { status: 400 }
    )
  }

  if (bookingDate > latest) {
    return NextResponse.json(
      { error: `预约日期不能超过 ${latest.toLocaleDateString('zh-CN')}（30天内）` },
      { status: 400 }
    )
  }

  // 检查时间冲突
  const conflict = await prisma.booking.findFirst({
    where: {
      roomId,
      status: { in: ['PENDING', 'APPROVED'] },
      OR: [
        {
          startTime: { lt: end },
          endTime: { gt: start },
        },
      ],
    },
  })

  if (conflict) {
    return NextResponse.json({ error: '该时间段已有预约，请选择其他时间' }, { status: 409 })
  }

  // 计算审批截止时间（24小时内）
  const approvalDeadline = new Date(now.getTime() + 24 * 60 * 60 * 1000)

  // 创建预约
  const booking = await prisma.booking.create({
    data: {
      roomId,
      requesterId: session.user.id,
      requesterCompanyId: session.user.companyId,
      title,
      purpose: purpose || null,
      attendeeCount: parseInt(String(attendeeCount)),
      startTime: start,
      endTime: end,
      status: 'PENDING',
      approvalDeadline,
    },
    include: {
      room: true,
      requester: { select: { id: true, name: true, email: true } },
    },
  })

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      bookingId: booking.id,
      actorId: session.user.id,
      action: 'CREATED',
      detail: `${session.user.name} 提交了会议室预约申请`,
    },
  })

  return NextResponse.json(booking, { status: 201 })
}
