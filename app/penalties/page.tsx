'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'

const penaltyTypeLabels: Record<string, string> = {
  NO_SHOW: '爽约',
  FALSE_REJECTION: '虚假驳回',
}

const penaltyStatusLabels: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: '生效中', color: 'bg-red-100 text-red-700' },
  EXPIRED: { label: '已过期', color: 'bg-gray-100 text-gray-600' },
  LIFTED: { label: '已解除', color: 'bg-green-100 text-green-700' },
}

export default function PenaltiesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [penalties, setPenalties] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login')
      return
    }
    if (status === 'authenticated') {
      fetchPenalties()
    }
  }, [status, filterStatus])

  const fetchPenalties = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterStatus) params.set('status', filterStatus)
      const res = await fetch(`/api/penalties?${params}`)
      const data = await res.json()
      setPenalties(data)
    } catch (err) {
      console.error('获取惩罚记录失败:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">惩罚记录</h1>
          <p className="text-gray-500 mt-1">
            {session?.user.role === 'C_ADMIN' ? '全平台惩罚记录' : '我的惩罚记录'}
          </p>
        </div>

        {/* 状态筛选 */}
        <div className="flex gap-2 mb-6">
          {[
            { value: '', label: '全部' },
            { value: 'ACTIVE', label: '生效中' },
            { value: 'EXPIRED', label: '已过期' },
            { value: 'LIFTED', label: '已解除' },
          ].map((opt) => (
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

        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-400">加载中...</div>
        ) : penalties.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <div className="text-4xl mb-3">🎉</div>
            <p className="text-gray-500">暂无惩罚记录</p>
          </div>
        ) : (
          <div className="space-y-3">
            {penalties.map((penalty) => {
              const statusConfig = penaltyStatusLabels[penalty.status] || {
                label: penalty.status,
                color: 'bg-gray-100 text-gray-600',
              }

              return (
                <div key={penalty.id} className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusConfig.color}`}
                      >
                        {statusConfig.label}
                      </span>
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">
                        {penaltyTypeLabels[penalty.type] || penalty.type}
                      </span>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(penalty.createdAt).toLocaleDateString('zh-CN')}
                    </span>
                  </div>

                  {/* C_ADMIN 可以看到用户信息 */}
                  {session?.user.role === 'C_ADMIN' && (
                    <div className="mb-2">
                      <span className="text-sm font-medium text-gray-900">{penalty.user?.name}</span>
                      <span className="text-sm text-gray-400 ml-2">{penalty.company?.name}</span>
                    </div>
                  )}

                  <p className="text-sm text-gray-700 mb-2">{penalty.reason}</p>

                  {/* 限制时间 */}
                  <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                    {penalty.restrictUntil ? (
                      <span>
                        限制至：{new Date(penalty.restrictUntil).toLocaleDateString('zh-CN')}
                      </span>
                    ) : (
                      <span className="text-red-500 font-medium">永久限制</span>
                    )}

                    {/* 关联预约 */}
                    {penalty.booking && (
                      <span>
                        关联预约：{penalty.booking.title}（
                        {new Date(penalty.booking.startTime).toLocaleDateString('zh-CN')}）
                      </span>
                    )}
                  </div>

                  {/* 解除信息 */}
                  {penalty.status === 'LIFTED' && penalty.liftedBy && (
                    <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500">
                      <span>
                        由 {penalty.liftedBy.name} 于{' '}
                        {new Date(penalty.liftedAt).toLocaleDateString('zh-CN')} 解除
                      </span>
                      {penalty.liftReason && (
                        <span>，原因：{penalty.liftReason}</span>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* 惩罚规则说明 */}
        <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <p className="text-sm font-medium text-amber-700 mb-2">惩罚规则说明</p>
          <ul className="text-xs text-amber-600 space-y-1 list-disc list-inside">
            <li>第1次爽约：禁止预约7天</li>
            <li>第2次爽约：禁止预约30天</li>
            <li>第3次及以上爽约：永久禁止预约</li>
            <li>C公司管理员可根据实际情况手动解除惩罚</li>
          </ul>
        </div>
      </main>
    </div>
  )
}
