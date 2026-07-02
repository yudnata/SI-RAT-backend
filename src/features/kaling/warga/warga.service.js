import prisma from '../../../common/database.js';

export const getWargaListByKalingArea = async (kalingUserId) => {
  const kaling = await prisma.user.findUnique({
    where: { id: kalingUserId },
    select: { area: true },
  });

  if (!kaling || !kaling.area) return [];

  // Filter warga (MASYARAKAT) whose domisili/alamat/area matches the Kaling's area
  return prisma.user.findMany({
    where: {
      role: 'MASYARAKAT',
      domisili: kaling.area,
    },
    orderBy: { namaLengkap: 'asc' },
    select: {
      id: true,
      namaLengkap: true,
      nik: true,
      email: true,
      noWhatsapp: true,
      domisili: true,
      alamat: true,
      isVerified: true,
      createdAt: true,
    },
  });
};
