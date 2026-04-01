'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navigation from '@/components/Navigation'
import BookingStatusBadge from '@/components/BookingStatusBadge'

export default function AdminPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<any>(null)
  const [penalties, setPenalties] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [liftingId, setLiftingId] = useState<string | null>(null)
  const [liftReason, setLiftReason] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login')
      return
    }
    if (status === 'authenticated') {
      if (session?.user.role !== 'C_ADMIN') {
        router.push('/dashboard')
        return
      }
      fetchData()
    }
  }, [status])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [statsRes, penaltiesRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/penalties?status=ACTIVE'),
      ])
      const statsData = await statsRes.json()
      const penaltiesData = await penaltiesRes.json()
      setStats(statsData)
      setPenalties(penaltiesData)
    } catch (err) {
      console.error('获取数据失败:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleLiftPenalty = async (penaltyId: string) => {
    if (!liftReason.trim()) {
      alert('请填写解除原因')
      return
    }
    try {
      const res = await fetch(`/api/penalties/${penaltyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ liftReason }),
      })
      if (res.ok) {
        setLiftingId(null)
        setLiftReason('')
        fetchData()
      } else {
        const data = await res.json()
        alert(data.error || '操作失败')
      }
    } catch {
      alert('网络错误')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center h-64 text-gray-400">加载中...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">管理后台</h1>
          <p className="text-gray-500 mt-1">C公司全平台数据概览</p>
        </div>

        {stats && (
          <>
            {/* 概览统计 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              {[
                { label: '总预约数', value: stats.overview.totalBookings, color: 'text-blue-600' },
                { label: '待审批', value: stats.overview.pendingBookings, color: 'text-yellow-600' },
                { label: '已通过', value: stats.overview.approvedBookings, color: 'text-green-600' },
                { label: '已驳回', value: stats.overview.rejectedBookings, color: 'text-red-600' },
                { label: '已取消', value: stats.overview.cancelledBookings, color: 'text-gray-500' },
                { label: '已签到', value: stats.overview.checkedInBookings, color: 'text-blue-500' },
                { label: '本月预约', value: stats.overview.monthlyBookings, color: 'text-purple-600' },
                { label: '活跃惩罚', value: stats.overview.activePenalties, color: 'text-red-700' },
              ].map((item) => (
                <div key={item.label} className="bg-white rounded-xl border border-gray-200 p-4">
                  <p className="text-xs text-gray-500 mb-1">{item.label}</p>
                  <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
                </div>
              ))}
            </div>

            {/* 各会议室使用统计 */}
            {stats.roomStats.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 mb-6">
                <div className="p-5 border-b border-gray-100">
                  <h2 className="font-semibold text-gray-900">会议室使用统计</h2>
                </div>
                <div className="p-5">
                  <div className="space-y-3">
                    {stats.roomStats
                      .sort((a: any, b: any) => b._count.id - a._count.id)
                      .map((stat: any) => (
                        <div key={stat.roomId} className="flex items-center gap-3">
                          <span className="text-sm text-gray-700 w-24 flex-shrink-0">
                            {stat.room?.name || stat.roomId}
                          </span>
                          <div className="flex-1 bg-gray-100 rounded-full h-2">
                            <div
                              className="bg-blue-500 h-2 rounded-full"
                              style={{
                                width: `${Math.min(
                                  100,
                                  (stat._count.id /
                                    Math.max(...stats.roomStats.map((s: any) => s._count.id))) *
                                    100
                                )}%`,
                              }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-700 w-12 text-right">
                            {stat._count.id} 次
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* 今日安排 */}
            {stats.todayBookings.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 mb-6">
                <div className="p-5 border-b border-gray-100">
                  <h2 className="font-semibold text-gray-900">今日会议安排</h2>
                </div>
                <div className="divide-y divide-gray-100">
                  {stats.todayBookings.map((booking: any) => (
                    <Link
                      key={booking.id}
                      href={`/bookings/${booking.id}`}
                      className="flex items-center justify-between p-4 hover:bg-gray-50 transition"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{booking.title}</p>
                        <p className="text-sm text-gray-500 mt-0.5">
                          {booking.room?.name} · {booking.requesterCompany?.name} ·{' '}
                          {new Date(booking.startTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                          {' - '}
                          {new Date(booking.endTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <BookingStatusBadge status={booking.status} size="sm" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* 活跃惩罚记录 */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">活跃惩罚记录</h2>
            <Link href="/penalties" className="text-sm text-blue-600 hover:text-blue-700">
              查看全部
            </Link>
          </div>

          {penalties.length === 0 ? (
            <div className="p-8 text-center text-gray-400">当前没有活跃的惩罚记录</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {penalties.map((penalty) => (
                <div key={penalty.id} className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{penalty.user?.name}</span>
                        <span className="text-sm text-gray-400">({penalty.company?.name})</span>
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            penalty.type === 'NO_SHOW'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-orange-100 text-orange-700'
                          }`}
                        >
                          {penalty.type === 'NO_SHOW' ? '爽约' : '虚假驳回'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{penalty.reason}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {penalty.restrictUntil
                          ? `限制至 ${new Date(penalty.restrictUntil).toLocaleDateString('zh-CN')}`
                          : '永久限制'}
                        {' · '}
                        创建于 {new Date(penalty.createdAt).toLocaleDateString('zh-CN')}
                      </p>
                    </div>

                    <div>
                      {liftingId === penalty.id ? (
                        <div className="space-y-2 min-w-[200px]">
                          <input
                            type="text"
                            value={liftReason}
                            onChange={(e) => setLiftReason(e.target.value)}
                            placeholder="解除原因（必填）"
                            className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleLiftPenalty(penalty.id)}
                              className="flex-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-medium transition"
                            >
                              确认解除
                            </button>
                            <button
                              onClick={() => { setLiftingId(null); setLiftReason('') }}
                              className="flex-1 px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs hover:bg-gray-50 transition"
                            >
                              取消
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setLiftingId(penalty.id)}
                          className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50 transition"
                        >
                          解除惩罚
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
