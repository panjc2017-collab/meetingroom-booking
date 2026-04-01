'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navigation from '@/components/Navigation'
import BookingStatusBadge from '@/components/BookingStatusBadge'

export default function ApprovalsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login')
      return
    }
    if (status === 'authenticated') {
      if (session?.user.role !== 'B_ADMIN') {
        router.push('/dashboard')
        return
      }
      fetchPendingBookings()
    }
  }, [status])

  const fetchPendingBookings = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/bookings?status=PENDING&pageSize=50')
      const data = await res.json()
      setBookings(data.bookings || [])
    } catch (err) {
      console.error('获取待审批列表失败:', err)
    } finally {
      setLoading(false)
    }
  }

  // 计算距离审批截止时间
  const getDeadlineStatus = (approvalDeadline: string) => {
    const deadline = new Date(approvalDeadline)
    const now = new Date()
    const diffMs = deadline.getTime() - now.getTime()
    const diffHours = diffMs / (1000 * 60 * 60)

    if (diffMs < 0) {
      return { label: '已超时', color: 'text-red-600 bg-red-50' }
    } else if (diffHours < 2) {
      return { label: `${Math.round(diffHours * 60)}分钟后截止`, color: 'text-orange-600 bg-orange-50' }
    } else if (diffHours < 8) {
      return { label: `${Math.round(diffHours)}小时后截止`, color: 'text-yellow-600 bg-yellow-50' }
    } else {
      return { label: `${Math.round(diffHours)}小时后截止`, color: 'text-gray-500 bg-gray-50' }
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">审批工作台</h1>
            <p className="text-gray-500 mt-1">
              待审批：{bookings.length} 条
            </p>
          </div>
          <button
            onClick={fetchPendingBookings}
            className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition text-sm"
          >
            刷新
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-400">加载中...</div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <div className="text-4xl mb-3">✅</div>
            <p className="text-gray-500">当前没有待审批的预约</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking) => {
              const deadlineStatus = getDeadlineStatus(booking.approvalDeadline)
              return (
                <div
                  key={booking.id}
                  className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Link
                          href={`/bookings/${booking.id}`}
                          className="font-semibold text-gray-900 hover:text-blue-600 transition"
                        >
                          {booking.title}
                        </Link>
                        <BookingStatusBadge status={booking.status} size="sm" />
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${deadlineStatus.color}`}>
                          {deadlineStatus.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm text-gray-500">
                        <div>
                          <span className="text-xs text-gray-400">会议室</span>
                          <p className="text-gray-700 font-medium">{booking.room?.name}</p>
                        </div>
                        <div>
                          <span className="text-xs text-gray-400">申请公司</span>
                          <p className="text-gray-700 font-medium">{booking.requesterCompany?.name}</p>
                        </div>
                        <div>
                          <span className="text-xs text-gray-400">申请人</span>
                          <p className="text-gray-700 font-medium">{booking.requester?.name}</p>
                        </div>
                        <div>
                          <span className="text-xs text-gray-400">参会人数</span>
                          <p className="text-gray-700 font-medium">{booking.attendeeCount} 人</p>
                        </div>
                      </div>

                      <div className="mt-2 text-sm text-gray-500">
                        <span className="text-xs text-gray-400">会议时间：</span>
                        {new Date(booking.startTime).toLocaleString('zh-CN')}
                        {' - '}
                        {new Date(booking.endTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                      </div>

                      {booking.purpose && (
                        <div className="mt-1 text-sm text-gray-500">
                          <span className="text-xs text-gray-400">目的：</span>
                          {booking.purpose}
                        </div>
                      )}
                    </div>

                    {/* 快速操作 */}
                    <div className="ml-4 flex gap-2 flex-shrink-0">
                      <Link
                        href={`/bookings/${booking.id}`}
                        className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition text-sm"
                      >
                        详情
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
