'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navigation from '@/components/Navigation'
import BookingStatusBadge from '@/components/BookingStatusBadge'

// 统计卡片组件
function StatCard({
  label,
  value,
  color = 'blue',
}: {
  label: string
  value: number | string
  color?: string
}) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    red: 'bg-red-50 text-red-700',
    purple: 'bg-purple-50 text-purple-700',
    gray: 'bg-gray-50 text-gray-700',
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className={`text-3xl font-bold ${colors[color]?.split(' ')[1] || 'text-gray-900'}`}>
        {value}
      </p>
    </div>
  )
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [bookings, setBookings] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [penalties, setPenalties] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login')
      return
    }
    if (status === 'authenticated') {
      fetchData()
    }
  }, [status])

  const fetchData = async () => {
    try {
      // 根据角色获取不同数据
      if (session?.user.role === 'C_ADMIN') {
        const res = await fetch('/api/admin/stats')
        const data = await res.json()
        setStats(data)
      } else {
        const [bookingsRes, penaltiesRes] = await Promise.all([
          fetch('/api/bookings?pageSize=5'),
          session?.user.role === 'STAFF' ? fetch('/api/penalties?status=ACTIVE') : Promise.resolve(null),
        ])
        const bookingsData = await bookingsRes.json()
        setBookings(bookingsData.bookings || [])

        if (penaltiesRes) {
          const penaltiesData = await penaltiesRes.json()
          setPenalties(penaltiesData || [])
        }
      }
    } catch (err) {
      console.error('获取数据失败:', err)
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-400">加载中...</div>
        </div>
      </div>
    )
  }

  if (!session) return null

  const { user } = session

  // 计算预约统计
  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length
  const approvedCount = bookings.filter((b) => b.status === 'APPROVED').length
  const totalCount = bookings.length

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* 欢迎语 */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            你好，{user.name}
          </h1>
          <p className="text-gray-500 mt-1">
            {user.companyName} · {user.role === 'STAFF' ? '员工' : user.role === 'B_ADMIN' ? 'B公司管理员' : 'C公司管理员'}
          </p>
        </div>

        {/* A公司员工仪表板 */}
        {user.role === 'STAFF' && (
          <>
            {/* 惩罚提示 */}
            {penalties.length > 0 && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="font-medium text-red-700">您当前有预约限制</p>
                    {penalties.map((p) => (
                      <p key={p.id} className="text-sm text-red-600 mt-1">
                        {p.reason}
                        {p.restrictUntil
                          ? `（限制至 ${new Date(p.restrictUntil).toLocaleDateString('zh-CN')}）`
                          : '（永久限制）'}
                      </p>
                    ))}
                    <Link href="/penalties" className="text-sm text-red-700 underline mt-1 inline-block">
                      查看详情
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* 快速操作 */}
            <div className="mb-6">
              <Link
                href="/bookings/new"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                新建预约
              </Link>
            </div>

            {/* 统计卡片 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              <StatCard label="总预约数" value={totalCount} color="blue" />
              <StatCard label="待审批" value={pendingCount} color="yellow" />
              <StatCard label="已通过" value={approvedCount} color="green" />
              <StatCard label="活跃惩罚" value={penalties.length} color={penalties.length > 0 ? 'red' : 'gray'} />
            </div>

            {/* 最近预约 */}
            <div className="bg-white rounded-xl border border-gray-200">
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">最近预约</h2>
                <Link href="/bookings" className="text-sm text-blue-600 hover:text-blue-700">
                  查看全部
                </Link>
              </div>
              {bookings.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <p>暂无预约记录</p>
                  <Link href="/bookings/new" className="text-blue-600 text-sm mt-2 inline-block hover:underline">
                    立即创建预约
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {bookings.slice(0, 5).map((booking) => (
                    <Link
                      key={booking.id}
                      href={`/bookings/${booking.id}`}
                      className="flex items-center justify-between p-4 hover:bg-gray-50 transition"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{booking.title}</p>
                        <p className="text-sm text-gray-500 mt-0.5">
                          {booking.room?.name} ·{' '}
                          {new Date(booking.startTime).toLocaleDateString('zh-CN')}
                        </p>
                      </div>
                      <BookingStatusBadge status={booking.status} size="sm" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* B公司管理员仪表板 */}
        {user.role === 'B_ADMIN' && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
              <StatCard label="待审批" value={pendingCount} color="yellow" />
              <StatCard label="今日已通过" value={approvedCount} color="green" />
              <StatCard label="总记录数" value={totalCount} color="blue" />
            </div>

            {/* 待审批列表 */}
            <div className="bg-white rounded-xl border border-gray-200">
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">待审批预约</h2>
                <Link href="/approvals" className="text-sm text-blue-600 hover:text-blue-700">
                  审批工作台
                </Link>
              </div>
              {bookings.filter((b) => b.status === 'PENDING').length === 0 ? (
                <div className="p-8 text-center text-gray-400">暂无待审批预约</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {bookings
                    .filter((b) => b.status === 'PENDING')
                    .slice(0, 5)
                    .map((booking) => (
                      <Link
                        key={booking.id}
                        href={`/bookings/${booking.id}`}
                        className="flex items-center justify-between p-4 hover:bg-gray-50 transition"
                      >
                        <div>
                          <p className="font-medium text-gray-900">{booking.title}</p>
                          <p className="text-sm text-gray-500 mt-0.5">
                            {booking.room?.name} · {booking.requesterCompany?.name} ·{' '}
                            {new Date(booking.startTime).toLocaleString('zh-CN')}
                          </p>
                        </div>
                        <BookingStatusBadge status={booking.status} size="sm" />
                      </Link>
                    ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* C公司管理员仪表板 */}
        {user.role === 'C_ADMIN' && stats && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              <StatCard label="总预约数" value={stats.overview.totalBookings} color="blue" />
              <StatCard label="待审批" value={stats.overview.pendingBookings} color="yellow" />
              <StatCard label="活跃惩罚" value={stats.overview.activePenalties} color="red" />
              <StatCard label="本月预约" value={stats.overview.monthlyBookings} color="purple" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              <StatCard label="已通过" value={stats.overview.approvedBookings} color="green" />
              <StatCard label="已驳回" value={stats.overview.rejectedBookings} color="red" />
              <StatCard label="已取消" value={stats.overview.cancelledBookings} color="gray" />
              <StatCard label="已签到" value={stats.overview.checkedInBookings} color="blue" />
            </div>

            {/* 今日预约 */}
            <div className="bg-white rounded-xl border border-gray-200">
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">今日会议室安排</h2>
                <Link href="/admin" className="text-sm text-blue-600 hover:text-blue-700">
                  管理后台
                </Link>
              </div>
              {stats.todayBookings.length === 0 ? (
                <div className="p-8 text-center text-gray-400">今日暂无会议安排</div>
              ) : (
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
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
