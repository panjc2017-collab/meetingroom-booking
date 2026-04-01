import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/admin/stats - 获取全平台统计（C_ADMIN）
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  if (session.user.role !== 'C_ADMIN') {
    return NextResponse.json({ error: '权限不足' }, { status: 403 })
  }

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const [
    totalBookings,
    pendingBookings,
    approvedBookings,
    rejectedBookings,
    cancelledBookings,
    checkedInBookings,
    monthlyBookings,
    activePenalties,
    totalRooms,
  ] = await Promise.all([
    prisma.booking.count(),
    prisma.booking.count({ where: { status: 'PENDING' } }),
    prisma.booking.count({ where: { status: 'APPROVED' } }),
    prisma.booking.count({ where: { status: 'REJECTED' } }),
    prisma.booking.count({ where: { status: 'CANCELLED' } }),
    prisma.booking.count({ where: { status: 'CHECKED_IN' } }),
    prisma.booking.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.penalty.count({ where: { status: 'ACTIVE' } }),
    prisma.room.count({ where: { isActive: true } }),
  ])

  // 今日会议室占用情况
  const todayBookings = await prisma.booking.findMany({
    where: {
      status: { in: ['APPROVED', 'CHECKED_IN'] },
      startTime: { gte: startOfToday },
      endTime: { lt: new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000) },
    },
    include: {
      room: { select: { id: true, name: true } },
      requesterCompany: { select: { id: true, name: true } },
    },
    orderBy: { startTime: 'asc' },
  })

  // 各会议室预约次数统计
  const roomStats = await prisma.booking.groupBy({
    by: ['roomId'],
    _count: { id: true },
    where: { status: { in: ['APPROVED', 'CHECKED_IN'] } },
  })

  const roomDetails = await prisma.room.findMany({
    where: { id: { in: roomStats.map((r) => r.roomId) } },
    select: { id: true, name: true },
  })

  const roomStatsWithName = roomStats.map((stat) => ({
    ...stat,
    room: roomDetails.find((r) => r.id === stat.roomId),
  }))

  return NextResponse.json({
    overview: {
      totalBookings,
      pendingBookings,
      approvedBookings,
      rejectedBookings,
      cancelledBookings,
      checkedInBookings,
      monthlyBookings,
      activePenalties,
      totalRooms,
    },
    todayBookings,
    roomStats: roomStatsWithName,
  })
}
