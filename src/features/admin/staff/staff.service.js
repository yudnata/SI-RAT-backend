import bcrypt from 'bcryptjs';
import prisma from '../../../common/database.js';
import { ConflictError, NotFoundError } from '../../../common/utils/errors.js';

const SALT_ROUNDS = 10;

const formatStaff = (staff) => ({
  id: staff.id,
  namaLengkap: staff.namaLengkap,
  nik: staff.nik,
  email: staff.email,
  noWhatsapp: staff.noWhatsapp,
  role: staff.role,
  area: staff.area,
  isActive: staff.isActive,
  createdAt: staff.createdAt,
});

export const getAllStaff = async () => {
  const staff = await prisma.user.findMany({
    where: {
      role: { in: ['KALING', 'KELURAHAN'] },
    },
    orderBy: { createdAt: 'desc' },
  });
  return staff.map(formatStaff);
};

export const createStaff = async (data) => {
  // Check if email already exists
  const existingEmail = await prisma.user.findUnique({
    where: { email: data.email },
  });
  if (existingEmail) throw new ConflictError('Email sudah terdaftar');

  // We generate a dummy NIK for staff if not provided because NIK is a unique field in our db.
  // In a real app, staff would either input their NIK or it wouldn't be unique/required for all.
  // Let's generate a unique dummy NIK based on timestamp
  const dummyNik = `STAFF-${Date.now().toString().slice(-10)}`;

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

  const staff = await prisma.user.create({
    data: {
      namaLengkap: data.namaLengkap,
      email: data.email,
      nik: dummyNik,
      passwordHash,
      role: data.role,
      area: data.area,
      isActive: true,
      isVerified: true,
    },
  });

  return formatStaff(staff);
};

export const updateStaff = async (id, data) => {
  const existingStaff = await prisma.user.findUnique({ where: { id } });
  if (!existingStaff || !['KALING', 'KELURAHAN'].includes(existingStaff.role)) {
    throw new NotFoundError('Akun staf tidak ditemukan');
  }

  const updateData = { ...data };
  if (data.password) {
    updateData.passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
    delete updateData.password;
  }

  if (data.email && data.email !== existingStaff.email) {
    const existingEmail = await prisma.user.findUnique({ where: { email: data.email } });
    if (existingEmail) throw new ConflictError('Email sudah terdaftar');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: updateData,
  });

  return formatStaff(updated);
};

export const toggleStaffStatus = async (id, isActive) => {
  const existingStaff = await prisma.user.findUnique({ where: { id } });
  if (!existingStaff || !['KALING', 'KELURAHAN'].includes(existingStaff.role)) {
    throw new NotFoundError('Akun staf tidak ditemukan');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { isActive },
  });

  return formatStaff(updated);
};

export const deleteStaff = async (id) => {
  const existingStaff = await prisma.user.findUnique({ where: { id } });
  if (!existingStaff || !['KALING', 'KELURAHAN'].includes(existingStaff.role)) {
    throw new NotFoundError('Akun staf tidak ditemukan');
  }

  // Check if staff has processed any submissions before deleting
  const hasSubmissions = await prisma.submission.findFirst({
    where: {
      OR: [
        { assignedKalingId: id },
        { assignedKelurahanId: id },
      ],
    },
  });

  if (hasSubmissions) {
    // If they have processed submissions, we de-activate them instead of deleting to preserve database history
    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });
    return { success: true, message: 'Akun staf dinonaktifkan karena memiliki riwayat aktivitas', data: formatStaff(updated) };
  }

  await prisma.user.delete({ where: { id } });
  return { success: true, message: 'Akun staf berhasil dihapus' };
};
