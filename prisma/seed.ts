import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('开始初始化种子数据...')

  // 创建公司
  const companyC = await prisma.company.upsert({
    where: { name: 'C公司' },
    update: {},
    create: {
      name: 'C公司',
      role: 'COMPANY_C',
    },
  })

  const companyA = await prisma.company.upsert({
    where: { name: 'A公司' },
    update: {},
    create: {
      name: 'A公司',
      role: 'COMPANY_A',
    },
  })

  const companyB = await prisma.company.upsert({
    where: { name: 'B公司' },
    update: {},
    create: {
      name: 'B公司',
      role: 'COMPANY_B',
    },
  })

  console.log('公司创建完成:', companyA.name, companyB.name, companyC.name)

  // 创建用户
  const passwordHash = await bcrypt.hash('password123', 10)

  const cAdmin = await prisma.user.upsert({
    where: { email: 'c_admin@test.com' },
    update: {},
    create: {
      name: 'C公司管理员',
      email: 'c_admin@test.com',
      passwordHash,
      role: 'C_ADMIN',
      companyId: companyC.id,
    },
  })

  const aStaff = await prisma.user.upsert({
    where: { email: 'a_staff@test.com' },
    update: {},
    create: {
      name: 'A公司员工',
      email: 'a_staff@test.com',
      passwordHash,
      role: 'STAFF',
      companyId: companyA.id,
    },
  })

  const bAdmin = await prisma.user.upsert({
    where: { email: 'b_admin@test.com' },
    update: {},
    create: {
      name: 'B公司管理员',
      email: 'b_admin@test.com',
      passwordHash,
      role: 'B_ADMIN',
      companyId: companyB.id,
    },
  })

  console.log('用户创建完成:', cAdmin.email, aStaff.email, bAdmin.email)

  // 创建7个会议室
  const rooms = [
    {
      name: '金科1',
      capacity: 10,
      description: '标准会议室，适合小型会议',
      amenities: '投影仪,白板,视频会议设备',
    },
    {
      name: '金科2',
      capacity: 20,
      description: '中型会议室，适合部门会议',
      amenities: '投影仪,白板,视频会议设备,音响系统',
    },
    {
      name: '金科3',
      capacity: 30,
      description: '大型会议室，适合全体会议',
      amenities: '投影仪,白板,视频会议设备,音响系统,同声传译',
    },
    {
      name: '博士后工作站',
      capacity: 15,
      description: '学术交流专用会议室',
      amenities: '投影仪,白板,学术资料库访问',
    },
    {
      name: '监管辅导区',
      capacity: 8,
      description: '合规监管专用区域',
      amenities: '投影仪,保密设备,录音设备',
    },
    {
      name: '路演活动区',
      capacity: 50,
      description: '大型路演及活动场地',
      amenities: '舞台,LED大屏,音响系统,灯光系统',
    },
    {
      name: '院士会客厅',
      capacity: 12,
      description: '高端接待会客场所',
      amenities: '投影仪,高端茶具,音响系统,装饰艺术品',
    },
  ]

  for (const room of rooms) {
    await prisma.room.upsert({
      where: { name: room.name },
      update: {},
      create: room,
    })
  }

  console.log('会议室创建完成，共创建', rooms.length, '个会议室')
  console.log('种子数据初始化完成！')
  console.log('\n测试账号：')
  console.log('C公司管理员: c_admin@test.com / password123')
  console.log('A公司员工:   a_staff@test.com / password123')
  console.log('B公司管理员: b_admin@test.com / password123')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
