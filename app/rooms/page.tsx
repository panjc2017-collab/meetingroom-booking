'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navigation from '@/components/Navigation'

interface Room {
  id: string
  name: string
  capacity: number
  description: string | null
  amenities: string | null
  isActive: boolean
}

// 会议室图标映射（用简单图标区分）
const roomIcons: Record<string, string> = {
  '金科1': '🏢',
  '金科2': '🏢',
  '金科3': '🏢',
  '博士后工作站': '🎓',
  '监管辅导区': '📋',
  '路演活动区': '🎤',
  '院士会客厅': '⭐',
}

export default function RoomsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login')
      return
    }
    if (status === 'authenticated') {
      fetch('/api/rooms')
        .then((r) => r.json())
        .then((data) => setRooms(data))
        .catch(console.error)
        .finally(() => setLoading(false))
    }
  }, [status])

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

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">会议室</h1>
            <p className="text-gray-500 mt-1">B公司共有 {rooms.length} 个会议室</p>
          </div>
          {session?.user.role === 'STAFF' && (
            <Link
              href="/bookings/new"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition text-sm"
            >
              立即预约
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition"
            >
              {/* 标题行 */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{roomIcons[room.name] || '🏛️'}</span>
                  <h2 className="font-semibold text-gray-900">{room.name}</h2>
                </div>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    room.isActive
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {room.isActive ? '可用' : '维护中'}
                </span>
              </div>

              {/* 容量 */}
              <div className="flex items-center gap-1.5 text-gray-500 text-sm mb-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span>容纳 {room.capacity} 人</span>
              </div>

              {/* 描述 */}
              {room.description && (
                <p className="text-sm text-gray-500 mb-3">{room.description}</p>
              )}

              {/* 设施 */}
              {room.amenities && (
                <div className="flex flex-wrap gap-1.5">
                  {room.amenities.split(',').map((a, i) => (
                    <span
                      key={i}
                      className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full"
                    >
                      {a.trim()}
                    </span>
                  ))}
                </div>
              )}

              {/* 预约按钮（仅A公司员工） */}
              {session?.user.role === 'STAFF' && room.isActive && (
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <Link
                    href={`/bookings/new?roomId=${room.id}`}
                    className="block text-center text-sm font-medium text-blue-600 hover:text-blue-700 transition"
                  >
                    预约此会议室
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
