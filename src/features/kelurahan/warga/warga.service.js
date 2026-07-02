import prisma from '../../../common/database.js';
import { NotFoundError } from '../../../common/utils/errors.js';

export const getWargaQueue = async () => {
  return prisma.user.findMany({
    where: { role: 'MASYARAKAT' },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      namaLengkap: true,
      nik: true,
      email: true,
      noWhatsapp: true,
      domisili: true,
      alamat: true,
      isVerified: true,
      isActive: true,
      createdAt: true,
    },
  });
};

export const verifyWarga = async (wargaId, isVerified) => {
  const citizen = await prisma.user.findFirst({
    where: { id: wargaId, role: 'MASYARAKAT' },
  });

  if (!citizen) throw new NotFoundError('Warga tidak ditemukan');

  return prisma.user.update({
    where: { id: wargaId },
    data: { isVerified },
    select: {
      id: true,
      namaLengkap: true,
      nik: true,
      isVerified: true,
    },
  });
};
