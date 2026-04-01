import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// POST /api/cron/no-show - 处理爽约（定时任务）
// 检查签到截止时间已过但未签到的预约，自动标记并执行惩罚
export async function POST(request: NextRequest) {
  // 验证 cron secret
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }

  const now = new Date()

  // 查找已审批通过、签到截止时间已过、但未签到的预约
  const noShowBookings = await prisma.booking.findMany({
    where: {
      status: 'APPROVED',
      checkinDeadline: { lt: now },
      checkedInAt: null,
    },
    include: {
      requester: true,
      requesterCompany: true,
    },
  })

  const results = []

  for (const booking of noShowBookings) {
    try {
      // 更新预约状态为 NO_SHOW
      await prisma.booking.update({
        where: { id: booking.id },
        data: { status: 'NO_SHOW' },
      })

      // 统计该用户历史爽约次数（不含当前）
      const previousNoShows = await prisma.penalty.count({
        where: {
          userId: booking.requesterId,
          type: 'NO_SHOW',
        },
      })

      // 根据次数确定惩罚期限
      let restrictUntil: Date | null = null
      let reason: string

      if (previousNoShows === 0) {
        // 第1次：禁7天
        restrictUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
        reason = '首次爽约，禁止预约7天'
      } else if (previousNoShows === 1) {
        // 第2次：禁30天
        restrictUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        reason = '第二次爽约，禁止预约30天'
      } else {
        // 第3次及以上：永久禁止
        restrictUntil = null
        reason = '第三次爽约，永久禁止预约'
      }

      // 创建惩罚记录
      await prisma.penalty.create({
        data: {
          type: 'NO_SHOW',
          status: 'ACTIVE',
          userId: booking.requesterId,
          companyId: booking.requesterCompanyId,
          bookingId: booking.id,
          reason,
          restrictUntil,
        },
      })

      // 记录审计日志
      await prisma.auditLog.create({
        data: {
          bookingId: booking.id,
          action: 'NO_SHOW',
          detail: `系统自动标记爽约，${reason}`,
        },
      })

      results.push({
        bookingId: booking.id,
        userId: booking.requesterId,
        userName: booking.requester.name,
        noShowCount: previousNoShows + 1,
        restrictUntil,
        reason,
      })
    } catch (error) {
      console.error(`处理预约 ${booking.id} 爽约失败:`, error)
    }
  }

  return NextResponse.json({
    processed: results.length,
    results,
  })
}
