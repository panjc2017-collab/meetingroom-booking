'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navigation from '@/components/Navigation'
import BookingStatusBadge from '@/components/BookingStatusBadge'

const statusOptions = [
  { value: '', label: '全部' },
  { value: 'PENDING', label: '待审批' },
  { value: 'APPROVED', label: '已通过' },
  { value: 'REJECTED', label: '已驳回' },
  { value: 'CANCELLED', label: '已取消' },
  { value: 'CHECKED_IN', label: '已签到' },
  { value: 'NO_SHOW', label: '爽约' },
]

export default function BookingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [bookings, setBookings] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login')
      return
    }
    if (status === 'authenticated') {
      fetchBookings()
    }
  }, [status, filterStatus])

  const fetchBookings = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterStatus) params.set('status', filterStatus)
      params.set('pageSize', '50')

      const res = await fetch(`/api/bookings?${params}`)
      const data = await res.json()
      setBookings(data.bookings || [])
      setTotal(data.total || 0)
    } catch (err) {
      console.error('获取预约失败:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">预约记录</h1>
            <p className="text-gray-500 mt-1">共 {total} 条记录</p>
          </div>
          {session?.user.role === 'STAFF' && (
            <Link
              href="/bookings/new"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition text-sm"
            >
              新建预约
            </Link>
          )}
        </div>

        {/* 状态筛选 */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {statusOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilterStatus(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                filterStatus === opt.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* 预约列表 */}
        <div className="bg-white rounded-xl border border-gray-200">
          {loading ? (
            <div className="p-8 text-center text-gray-400">加载中...</div>
          ) : bookings.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-400 mb-2">暂无预约记录</p>
              {session?.user.role === 'STAFF' && (
                <Link href="/bookings/new" className="text-blue-600 text-sm hover:underline">
                  立即创建预约
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {/* 表头 */}
              <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-gray-50 text-xs font-medium text-gray-500 rounded-t-xl">
                <div className="col-span-3">预约主题</div>
                <div className="col-span-2">会议室</div>
                {(session?.user.role === 'B_ADMIN' || session?.user.role === 'C_ADMIN') && (
                  <div className="col-span-2">申请方</div>
                )}
                <div className="col-span-3">时间</div>
                <div className="col-span-1">人数</div>
                <div className="col-span-1">状态</div>
              </div>

              {bookings.map((booking) => (
                <Link
                  key={booking.id}
                  href={`/bookings/${booking.id}`}
                  className="grid grid-cols-12 gap-4 px-5 py-4 hover:bg-gray-50 transition items-center"
                >
                  <div className="col-span-3">
                    <p className="font-medium text-gray-900 truncate">{booking.title}</p>
                    {booking.purpose && (
                      <p className="text-xs text-gray-400 truncate mt-0.5">{booking.purpose}</p>
                    )}
                  </div>
                  <div className="col-span-2 text-sm text-gray-600">{booking.room?.name}</div>
                  {(session?.user.role === 'B_ADMIN' || session?.user.role === 'C_ADMIN') && (
                    <div className="col-span-2 text-sm text-gray-600">
                      {booking.requesterCompany?.name}
                    </div>
                  )}
                  <div className="col-span-3 text-sm text-gray-600">
                    <p>{new Date(booking.startTime).toLocaleDateString('zh-CN')}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(booking.startTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                      {' - '}
                      {new Date(booking.endTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="col-span-1 text-sm text-gray-600">{booking.attendeeCount}人</div>
                  <div className="col-span-1">
                    <BookingStatusBadge status={booking.status} size="sm" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
