import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/rooms/[roomId]/availability?startDate=&endDate=
// 获取会议室在指定日期范围内的占用情况
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  const { roomId } = await params
  const { searchParams } = new URL(request.url)
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')

  if (!startDate || !endDate) {
    return NextResponse.json({ error: '请提供 startDate 和 endDate' }, { status: 400 })
  }

  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)
  const end = new Date(endDate)
  end.setHours(23, 59, 59, 999)

  // 查询该时间范围内已有的预约（排除已取消/已驳回）
  const bookings = await prisma.booking.findMany({
    where: {
      roomId,
      status: { in: ['PENDING', 'APPROVED'] },
      startTime: { gte: start },
      endTime: { lte: end },
    },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      status: true,
      title: true,
    },
    orderBy: { startTime: 'asc' },
  })

  return NextResponse.json(bookings)
}
