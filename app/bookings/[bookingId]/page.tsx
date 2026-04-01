'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Navigation from '@/components/Navigation'
import BookingStatusBadge from '@/components/BookingStatusBadge'

// 审计动作显示文字
const actionLabels: Record<string, string> = {
  CREATED: '提交申请',
  APPROVED: '审批通过',
  REJECTED: '审批驳回',
  CANCELLED: '取消预约',
  CHECKED_IN: '签到确认',
  NO_SHOW: '标记爽约',
}

export default function BookingDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const bookingId = params.bookingId as string

  const [booking, setBooking] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectForm, setShowRejectForm] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [showCancelForm, setShowCancelForm] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login')
      return
    }
    if (status === 'authenticated') {
      fetchBooking()
    }
  }, [status, bookingId])

  const fetchBooking = async () => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}`)
      if (!res.ok) {
        const data = await res.json()
        setError(data.error || '获取失败')
        return
      }
      const data = await res.json()
      setBooking(data)
    } catch {
      setError('网络错误')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    setActionLoading(true)
    try {
      const res = await fetch(`/api/bookings/${bookingId}/approve`, { method: 'POST' })
      if (res.ok) {
        fetchBooking()
      } else {
        const data = await res.json()
        alert(data.error || '操作失败')
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('请填写驳回原因')
      return
    }
    setActionLoading(true)
    try {
      const res = await fetch(`/api/bookings/${bookingId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectReason }),
      })
      if (res.ok) {
        setShowRejectForm(false)
        fetchBooking()
      } else {
        const data = await res.json()
        alert(data.error || '操作失败')
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancel = async () => {
    setActionLoading(true)
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', cancelReason }),
      })
      if (res.ok) {
        setShowCancelForm(false)
        fetchBooking()
      } else {
        const data = await res.json()
        alert(data.error || '操作失败')
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleCheckin = async () => {
    setActionLoading(true)
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkin`, { method: 'POST' })
      if (res.ok) {
        fetchBooking()
      } else {
        const data = await res.json()
        alert(data.error || '签到失败')
      }
    } finally {
      setActionLoading(false)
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

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-600">{error}</div>
        </div>
      </div>
    )
  }

  if (!booking) return null

  const now = new Date()
  const isCreator = session?.user.id === booking.requesterId
  const isBAdmin = session?.user.role === 'B_ADMIN'

  // 判断是否在签到时间窗口内
  const checkinWindowStart = new Date(new Date(booking.startTime).getTime() - 15 * 60 * 1000)
  const checkinDeadline = booking.checkinDeadline
    ? new Date(booking.checkinDeadline)
    : new Date(new Date(booking.startTime).getTime() + 30 * 60 * 1000)
  const isInCheckinWindow = now >= checkinWindowStart && now <= checkinDeadline

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* 返回 */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6 transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          返回
        </button>

        {/* 主要信息卡片 */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{booking.title}</h1>
              <p className="text-gray-500 text-sm mt-1">{booking.room?.name}</p>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <InfoRow label="申请公司" value={booking.requesterCompany?.name} />
            <InfoRow label="申请人" value={booking.requester?.name} />
            <InfoRow
              label="会议时间"
              value={`${new Date(booking.startTime).toLocaleString('zh-CN')} - ${new Date(booking.endTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`}
            />
            <InfoRow label="参会人数" value={`${booking.attendeeCount} 人`} />
            {booking.purpose && (
              <InfoRow label="会议目的" value={booking.purpose} fullWidth />
            )}
            <InfoRow
              label="申请时间"
              value={new Date(booking.createdAt).toLocaleString('zh-CN')}
            />
            <InfoRow
              label="审批截止"
              value={new Date(booking.approvalDeadline).toLocaleString('zh-CN')}
            />
            {booking.reviewer && (
              <InfoRow label="审批人" value={booking.reviewer.name} />
            )}
            {booking.reviewNote && (
              <InfoRow label="驳回原因" value={booking.reviewNote} fullWidth />
            )}
            {booking.checkinDeadline && (
              <InfoRow
                label="签到截止"
                value={new Date(booking.checkinDeadline).toLocaleString('zh-CN')}
              />
            )}
            {booking.checkedInAt && (
              <InfoRow
                label="签到时间"
                value={new Date(booking.checkedInAt).toLocaleString('zh-CN')}
              />
            )}
          </div>
        </div>

        {/* 操作区 */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
          <h2 className="font-semibold text-gray-900 mb-4">操作</h2>

          {/* 申请人取消 */}
          {isCreator && ['PENDING', 'APPROVED'].includes(booking.status) && (
            <>
              {!showCancelForm ? (
                <button
                  onClick={() => setShowCancelForm(true)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm"
                >
                  取消预约
                </button>
              ) : (
                <div className="space-y-3">
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="请输入取消原因（选填）"
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleCancel}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition"
                    >
                      {actionLoading ? '处理中...' : '确认取消'}
                    </button>
                    <button
                      onClick={() => setShowCancelForm(false)}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition"
                    >
                      返回
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* B管理员审批 */}
          {isBAdmin && booking.status === 'PENDING' && (
            <div className="space-y-3">
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="mr-3 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition"
              >
                {actionLoading ? '处理中...' : '审批通过'}
              </button>

              {!showRejectForm ? (
                <button
                  onClick={() => setShowRejectForm(true)}
                  className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition text-sm"
                >
                  驳回
                </button>
              ) : (
                <div className="space-y-3 mt-3">
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="请输入驳回原因（必填）"
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleReject}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition"
                    >
                      {actionLoading ? '处理中...' : '确认驳回'}
                    </button>
                    <button
                      onClick={() => setShowRejectForm(false)}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition"
                    >
                      返回
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 签到按钮 */}
          {isCreator &&
            booking.status === 'APPROVED' &&
            !booking.checkedInAt && (
              <div>
                {isInCheckinWindow ? (
                  <button
                    onClick={handleCheckin}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition"
                  >
                    {actionLoading ? '签到中...' : '立即签到'}
                  </button>
                ) : now < checkinWindowStart ? (
                  <p className="text-sm text-gray-500">
                    签到窗口：{checkinWindowStart.toLocaleString('zh-CN')} - {checkinDeadline.toLocaleString('zh-CN')}
                  </p>
                ) : (
                  <p className="text-sm text-red-500">已超过签到时间</p>
                )}
              </div>
            )}

          {/* 无可用操作 */}
          {!isCreator &&
            !isBAdmin &&
            booking.status !== 'PENDING' && (
              <p className="text-sm text-gray-400">暂无可用操作</p>
            )}
        </div>

        {/* 审计时间轴 */}
        {booking.auditLogs && booking.auditLogs.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">操作记录</h2>
            <div className="space-y-3">
              {booking.auditLogs.map((log: any, index: number) => (
                <div key={log.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 mt-1 flex-shrink-0" />
                    {index < booking.auditLogs.length - 1 && (
                      <div className="w-0.5 flex-1 bg-gray-200 mt-1" />
                    )}
                  </div>
                  <div className="pb-3">
                    <p className="text-sm font-medium text-gray-900">
                      {actionLabels[log.action] || log.action}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{log.detail}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(log.createdAt).toLocaleString('zh-CN')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

// 信息行组件
function InfoRow({
  label,
  value,
  fullWidth = false,
}: {
  label: string
  value?: string | null
  fullWidth?: boolean
}) {
  if (!value) return null
  return (
    <div className={fullWidth ? 'col-span-2' : ''}>
      <p className="text-xs text-gray-400 mb-0.5">{label}</p>
      <p className="text-sm text-gray-900">{value}</p>
    </div>
  )
}
