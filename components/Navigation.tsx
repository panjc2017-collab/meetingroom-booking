'use client'

import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

// 角色显示名称映射
const roleLabels: Record<string, string> = {
  STAFF: '员工',
  B_ADMIN: '管理员',
  C_ADMIN: '超级管理员',
}

const companyRoleColors: Record<string, string> = {
  COMPANY_A: 'bg-green-100 text-green-700',
  COMPANY_B: 'bg-blue-100 text-blue-700',
  COMPANY_C: 'bg-purple-100 text-purple-700',
}

export default function Navigation() {
  const { data: session } = useSession()
  const pathname = usePathname()

  if (!session) return null

  const { user } = session

  // 根据角色定义导航菜单
  const navItems = [
    { href: '/dashboard', label: '仪表板', roles: ['STAFF', 'B_ADMIN', 'C_ADMIN'] },
    { href: '/rooms', label: '会议室', roles: ['STAFF', 'B_ADMIN', 'C_ADMIN'] },
    { href: '/bookings', label: '预约记录', roles: ['STAFF', 'B_ADMIN', 'C_ADMIN'] },
    { href: '/bookings/new', label: '新建预约', roles: ['STAFF'] },
    { href: '/approvals', label: '审批工作台', roles: ['B_ADMIN'] },
    { href: '/penalties', label: '惩罚记录', roles: ['STAFF', 'C_ADMIN'] },
    { href: '/admin', label: '管理后台', roles: ['C_ADMIN'] },
  ]

  const visibleItems = navItems.filter((item) => item.roles.includes(user.role))

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* 左侧：Logo + 导航链接 */}
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <span className="font-semibold text-gray-900 hidden sm:block">会议室预约</span>
            </Link>

            {/* 导航链接 */}
            <div className="hidden md:flex items-center gap-1">
              {visibleItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    pathname === item.href || pathname.startsWith(item.href + '/')
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {/* 右侧：用户信息 + 退出 */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  companyRoleColors[user.companyRole] || 'bg-gray-100 text-gray-700'
                }`}
              >
                {user.companyName}
              </span>
              <span className="text-sm text-gray-700 hidden sm:block">
                {user.name}
              </span>
              <span className="text-xs text-gray-400 hidden sm:block">
                {roleLabels[user.role] || user.role}
              </span>
            </div>

            <button
              onClick={() => signOut({ callbackUrl: '/auth/login' })}
              className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
            >
              退出
            </button>
          </div>
        </div>
      </div>

      {/* 移动端导航 */}
      <div className="md:hidden border-t border-gray-100 px-4 py-2 flex gap-2 overflow-x-auto">
        {visibleItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              pathname === item.href
                ? 'bg-blue-50 text-blue-600'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
