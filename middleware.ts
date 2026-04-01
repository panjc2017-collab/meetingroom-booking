import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const pathname = req.nextUrl.pathname

    // 未登录用户重定向到登录页
    if (!token) {
      return NextResponse.redirect(new URL('/auth/login', req.url))
    }

    // 角色权限控制
    const role = token.role as string

    // 新建预约：仅A公司员工
    if (pathname.startsWith('/bookings/new')) {
      if (role !== 'STAFF') {
        return NextResponse.redirect(new URL('/dashboard', req.url))
      }
    }

    // 审批工作台：仅B公司管理员
    if (pathname.startsWith('/approvals')) {
      if (role !== 'B_ADMIN') {
        return NextResponse.redirect(new URL('/dashboard', req.url))
      }
    }

    // 管理后台：仅C公司管理员
    if (pathname.startsWith('/admin')) {
      if (role !== 'C_ADMIN') {
        return NextResponse.redirect(new URL('/dashboard', req.url))
      }
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      // 返回 true 表示允许中间件处理该请求
      authorized: ({ token }) => !!token,
    },
  }
)

// 匹配需要鉴权的路由（排除登录页、API路由、静态文件）
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/rooms/:path*',
    '/bookings/:path*',
    '/approvals/:path*',
    '/admin/:path*',
    '/penalties/:path*',
  ],
}
