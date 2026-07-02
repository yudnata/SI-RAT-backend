import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../common/database.js';
import { UnauthorizedError, ConflictError, ValidationError } from '../../common/utils/errors.js';

const SALT_ROUNDS = 10;

/**
 * Generate JWT tokens
 */
const generateTokens = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
    namaLengkap: user.namaLengkap,
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });

  return { accessToken, refreshToken };
};

/**
 * Format user object for response (exclude sensitive data)
 */
const formatUser = (user) => ({
  id: user.id,
  namaLengkap: user.namaLengkap,
  nik: user.nik,
  email: user.email,
  noWhatsapp: user.noWhatsapp,
  role: user.role,
  domisili: user.domisili,
  alamat: user.alamat,
  tempatLahir: user.tempatLahir,
  tanggalLahir: user.tanggalLahir,
  jenisKelamin: user.jenisKelamin,
  agama: user.agama,
  pekerjaan: user.pekerjaan,
  area: user.area,
  isActive: user.isActive,
  isVerified: user.isVerified,
  createdAt: user.createdAt,
});

/**
 * Register a new masyarakat user
 */
export const registerUser = async (data) => {
  // Check for existing NIK
  const existingNik = await prisma.user.findUnique({ where: { nik: data.nik } });
  if (existingNik) throw new ConflictError('NIK sudah terdaftar');

  // Check for existing email
  const existingEmail = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingEmail) throw new ConflictError('Email sudah terdaftar');

  // Check for existing phone
  if (data.noWhatsapp) {
    const existingPhone = await prisma.user.findFirst({ where: { noWhatsapp: data.noWhatsapp } });
    if (existingPhone) throw new ConflictError('Nomor WhatsApp sudah terdaftar');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

  // Create user
  const user = await prisma.user.create({
    data: {
      namaLengkap: data.namaLengkap,
      nik: data.nik,
      email: data.email,
      noWhatsapp: data.noWhatsapp,
      passwordHash,
      role: 'MASYARAKAT',
      domisili: data.domisili,
      isActive: true,
      isVerified: false,
    },
  });

  // Log registration
  await prisma.systemLog.create({
    data: {
      actorId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'user',
      entityId: user.id,
      details: { role: 'MASYARAKAT', email: user.email },
    },
  });

  return { user: formatUser(user) };
};

/**
 * Login user with identifier (NIK/email/noWhatsapp) + password
 */
export const loginUser = async (identifier, password) => {
  // Find user by NIK, email, or phone
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { nik: identifier },
        { email: identifier },
        { noWhatsapp: identifier },
      ],
    },
  });

  if (!user) throw new UnauthorizedError('Akun tidak ditemukan');
  if (!user.isActive) throw new UnauthorizedError('Akun telah dinonaktifkan. Hubungi admin.');

  // Verify password
  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) throw new UnauthorizedError('Password salah');

  // Generate tokens
  const tokens = generateTokens(user);

  // Log login
  await prisma.systemLog.create({
    data: {
      actorId: user.id,
      action: 'USER_LOGIN',
      entityType: 'user',
      entityId: user.id,
      details: { role: user.role },
    },
  });

  return {
    user: formatUser(user),
    ...tokens,
  };
};

/**
 * Refresh access token
 */
export const refreshToken = async (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!user || !user.isActive) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const tokens = generateTokens(user);
    return { user: formatUser(user), ...tokens };
  } catch (err) {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
};

/**
 * Get current user by ID
 */
export const getCurrentUser = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new UnauthorizedError('User not found');
  return formatUser(user);
};
