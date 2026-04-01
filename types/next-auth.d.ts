import 'next-auth'
import { JWT } from 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      image?: string | null
      role: string
      companyId: string
      companyName: string
      companyRole: string
    }
  }

  interface User {
    id: string
    name?: string | null
    email?: string | null
    role: string
    companyId: string
    companyName: string
    companyRole: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: string
    companyId: string
    companyName: string
    companyRole: string
  }
}
