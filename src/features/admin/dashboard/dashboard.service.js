import prisma from '../../../common/database.js';

export const getDashboardStats = async () => {
  const [
    totalSubmissions,
    completedSubmissions,
    pendingKaling,
    pendingKelurahan,
    rejectedSubmissions,
    totalUsers,
    totalStaff,
  ] = await Promise.all([
    prisma.submission.count(),
    prisma.submission.count({ where: { status: 'SELESAI' } }),
    prisma.submission.count({ where: { status: 'VERIFIKASI_KALING' } }),
    prisma.submission.count({ where: { status: 'VERIFIKASI_KELURAHAN' } }),
    prisma.submission.count({ where: { status: 'DITOLAK' } }),
    prisma.user.count({ where: { role: 'MASYARAKAT' } }),
    prisma.user.count({ where: { role: { in: ['KALING', 'KELURAHAN'] } } }),
  ]);

  // Submissions per service type
  const submissionsByService = await prisma.submission.groupBy({
    by: ['serviceId'],
    _count: { id: true },
  });

  const services = await prisma.service.findMany({ select: { id: true, name: true } });
  const serviceStats = submissionsByService.map((item) => {
    const service = services.find((s) => s.id === item.serviceId);
    return {
      serviceId: item.serviceId,
      name: service ? service.name : 'Lainnya',
      count: item._count.id,
    };
  });

  // Recent activity logs
  const recentLogs = await prisma.systemLog.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { actor: { select: { namaLengkap: true, role: true } } },
  });

  return {
    submissions: {
      total: totalSubmissions,
      completed: completedSubmissions,
      pendingKaling,
      pendingKelurahan,
      rejected: rejectedSubmissions,
    },
    users: {
      masyarakat: totalUsers,
      staff: totalStaff,
    },
    serviceStats,
    recentLogs,
  };
};

export const getSystemLogs = async ({ page = 1, limit = 20 } = {}) => {
  const [logs, total] = await Promise.all([
    prisma.systemLog.findMany({
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { id: true, namaLengkap: true, role: true } } },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.systemLog.count(),
  ]);

  return { data: logs, total, page, limit };
};
