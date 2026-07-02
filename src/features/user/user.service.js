import prisma from '../../common/database.js';
import { NotFoundError } from '../../common/utils/errors.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../../common/cloudinary.js';

export const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, namaLengkap: true, nik: true, email: true, noWhatsapp: true,
      role: true, domisili: true, alamat: true, tempatLahir: true, tanggalLahir: true,
      jenisKelamin: true, agama: true, pekerjaan: true, area: true,
      isActive: true, isVerified: true, createdAt: true, updatedAt: true,
    },
  });
  if (!user) throw new NotFoundError('User not found');
  return user;
};

export const updateProfile = async (userId, data) => {
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true, namaLengkap: true, nik: true, email: true, noWhatsapp: true,
      role: true, domisili: true, alamat: true, tempatLahir: true, tanggalLahir: true,
      jenisKelamin: true, agama: true, pekerjaan: true, area: true,
      isActive: true, isVerified: true, createdAt: true, updatedAt: true,
    },
  });
  return user;
};

export const getUserDocuments = async (userId) => {
  return prisma.userDocument.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
};

export const uploadUserDocument = async (userId, file, documentKey, documentName) => {
  const result = await uploadToCloudinary(file.buffer, {
    folder: `sirat/users/${userId}/documents`,
  });

  const doc = await prisma.userDocument.upsert({
    where: { userId_documentKey: { userId, documentKey } },
    update: {
      documentName,
      fileUrl: result.url,
      filePublicId: result.public_id,
      fileName: file.originalname,
      fileType: file.mimetype,
      fileSize: file.size,
      uploadDate: new Date(),
    },
    create: {
      userId,
      documentKey,
      documentName,
      fileUrl: result.url,
      filePublicId: result.public_id,
      fileName: file.originalname,
      fileType: file.mimetype,
      fileSize: file.size,
    },
  });

  return doc;
};

export const deleteUserDocument = async (userId, documentId) => {
  const doc = await prisma.userDocument.findFirst({
    where: { id: documentId, userId },
  });
  if (!doc) throw new NotFoundError('Document not found');

  if (doc.filePublicId) {
    await deleteFromCloudinary(doc.filePublicId);
  }

  await prisma.userDocument.delete({ where: { id: documentId } });
  return { deleted: true };
};
