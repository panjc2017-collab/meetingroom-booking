'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { Suspense } from 'react'

interface Room {
  id: string
  name: string
  capacity: number
  description: string | null
}

// 时间段选项（09:00 - 18:00，每小时一个时间点）
const timeSlots = [
  '09:00', '10:00', '11:00', '12:00', '13:00',
  '14:00', '15:00', '16:00', '17:00', '18:00',
]

function NewBookingForm() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [availability, setAvailability] = useState<any[]>([])

  // 表单字段
  const [roomId, setRoomId] = useState(searchParams.get('roomId') || '')
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [title, setTitle] = useState('')
  const [purpose, setPurpose] = useState('')
  const [attendeeCount, setAttendeeCount] = useState('')

  // 日期范围限制
  const [minDate, setMinDate] = useState('')
  const [maxDate, setMaxDate] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login')
      return
    }
    if (status === 'authenticated') {
      if (session?.user.role !== 'STAFF' || session?.user.companyRole !== 'COMPANY_A') {
        router.push('/dashboard')
        return
      }

      // 计算可预约日期范围
      computeDateRange()

      // 获取会议室列表
      fetch('/api/rooms')
        .then((r) => r.json())
        .then(setRooms)
        .catch(console.error)
    }
  }, [status])

  // 当选择了会议室和日期后，获取可用性
  useEffect(() => {
    if (roomId && date) {
      fetchAvailability()
    }
  }, [roomId, date])

  const computeDateRange = () => {
    // 前端计算：今天 + 7工作日（简化版，不考虑节假日）
    const today = new Date()
    let workingDaysAdded = 0
    const earliest = new Date(today)
    while (workingDaysAdded < 7) {
      earliest.setDate(earliest.getDate() + 1)
      const day = earliest.getDay()
      if (day !== 0 && day !== 6) workingDaysAdded++
    }

    const latest = new Date(today)
    latest.setDate(latest.getDate() + 30)

    setMinDate(earliest.toISOString().split('T')[0])
    setMaxDate(latest.toISOString().split('T')[0])
  }

  const fetchAvailability = async () => {
    try {
      const startDate = date
      const endDate = date
      const res = await fetch(
        `/api/rooms/${roomId}/availability?startDate=${startDate}&endDate=${endDate}`
      )
      const data = await res.json()
      setAvailability(data)
    } catch {
      setAvailability([])
    }
  }

  // 判断某个时间段是否已被占用
  const isSlotOccupied = (slotTime: string) => {
    if (!date) return false
    const slotStart = new Date(`${date}T${slotTime}:00`)
    return availability.some((booking) => {
      const bookStart = new Date(booking.startTime)
      const bookEnd = new Date(booking.endTime)
      return slotStart >= bookStart && slotStart < bookEnd
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!roomId || !date || !startTime || !endTime || !title || !attendeeCount) {
      setError('请填写所有必填字段')
      return
    }

    if (startTime >= endTime) {
      setError('结束时间必须晚于开始时间')
      return
    }

    const startDateTime = `${date}T${startTime}:00`
    const endDateTime = `${date}T${endTime}:00`

    setLoading(true)
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          title,
          purpose,
          attendeeCount: parseInt(attendeeCount),
          startTime: startDateTime,
          endTime: endDateTime,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || '创建失败')
        return
      }

      router.push(`/bookings/${data.id}`)
    } catch {
      setError('网络错误，请重试')
    } finally {
      setLoading(false)
    }
  }

  const selectedRoom = rooms.find((r) => r.id === roomId)

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">新建预约</h1>
          <p className="text-gray-500 mt-1">
            可预约时间：提前7个工作日起，不超过30天
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 选择会议室 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                会议室 <span className="text-red-500">*</span>
              </label>
              <select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">请选择会议室</option>
                {rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}（容纳 {room.capacity} 人）
                  </option>
                ))}
              </select>
              {selectedRoom && (
                <p className="text-xs text-gray-400 mt-1">{selectedRoom.description}</p>
              )}
            </div>

            {/* 选择日期 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                预约日期 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={minDate}
                max={maxDate}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {minDate && (
                <p className="text-xs text-gray-400 mt-1">
                  可选范围：{minDate} 至 {maxDate}
                </p>
              )}
            </div>

            {/* 选择时间段 */}
            {date && roomId && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  时间段 <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-5 gap-2 mb-3">
                  {timeSlots.map((slot) => {
                    const occupied = isSlotOccupied(slot)
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={occupied}
                        onClick={() => {
                          // 点击设置开始/结束时间
                          if (!startTime || (startTime && endTime)) {
                            setStartTime(slot)
                            setEndTime('')
                          } else if (slot > startTime) {
                            setEndTime(slot)
                          } else {
                            setStartTime(slot)
                            setEndTime('')
                          }
                        }}
                        className={`py-2 text-xs rounded-lg font-medium transition ${
                          occupied
                            ? 'bg-red-50 text-red-400 cursor-not-allowed border border-red-100'
                            : startTime && endTime && slot >= startTime && slot < endTime
                            ? 'bg-blue-600 text-white border border-blue-600'
                            : slot === startTime
                            ? 'bg-blue-600 text-white border border-blue-600'
                            : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200'
                        }`}
                      >
                        {slot}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-gray-400">
                  点击选择开始时间，再次点击选择结束时间（红色为已占用）
                </p>

                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">开始时间</label>
                    <select
                      value={startTime}
                      onChange={(e) => { setStartTime(e.target.value); setEndTime('') }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">请选择</option>
                      {timeSlots.slice(0, -1).map((t) => (
                        <option key={t} value={t} disabled={isSlotOccupied(t)}>
                          {t} {isSlotOccupied(t) ? '(已占用)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">结束时间</label>
                    <select
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">请选择</option>
                      {timeSlots.filter((t) => !startTime || t > startTime).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* 会议主题 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                会议主题 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="请输入会议主题"
                required
                maxLength={100}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* 会议目的 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                会议目的
              </label>
              <textarea
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="请简要描述会议目的（选填）"
                rows={3}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>

            {/* 参会人数 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                参会人数 <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={attendeeCount}
                onChange={(e) => setAttendeeCount(e.target.value)}
                placeholder="请输入参会人数"
                required
                min={1}
                max={selectedRoom?.capacity || 200}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {selectedRoom && (
                <p className="text-xs text-gray-400 mt-1">
                  该会议室最多容纳 {selectedRoom.capacity} 人
                </p>
              )}
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => router.back()}
                className="flex-1 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium rounded-lg transition"
              >
                {loading ? '提交中...' : '提交申请'}
              </button>
            </div>
          </form>
        </div>

        {/* 说明 */}
        <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
          <p className="text-xs font-medium text-blue-700 mb-1">预约说明</p>
          <ul className="text-xs text-blue-600 space-y-1 list-disc list-inside">
            <li>预约需提前7个工作日提交</li>
            <li>B公司管理员将在24小时内完成审批</li>
            <li>通过后请在会议开始前15分钟至开始后30分钟内签到</li>
            <li>未签到将记为爽约，累计3次将永久禁止预约</li>
          </ul>
        </div>
      </main>
    </div>
  )
}

export default function NewBookingPage() {
  return (
    <Suspense fallback={<div>加载中...</div>}>
      <NewBookingForm />
    </Suspense>
  )
}
