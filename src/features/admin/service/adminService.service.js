import prisma from '../../../common/database.js';
import { ConflictError, NotFoundError } from '../../../common/utils/errors.js';

export const getAllServicesAdmin = async () => {
  return prisma.service.findMany({
    orderBy: { createdAt: 'desc' },
  });
};

export const createServiceAdmin = async (data) => {
  const existingService = await prisma.service.findUnique({
    where: { slug: data.slug },
  });
  if (existingService) throw new ConflictError('Slug layanan sudah terdaftar');

  return prisma.service.create({
    data: {
      ...data,
      tags: data.tags || [],
      requirements: data.requirements || [],
      requirementKeys: data.requirementKeys || [],
      flowSteps: data.flowSteps || [],
      specificFields: data.specificFields || [],
    },
  });
};

export const updateServiceAdmin = async (id, data) => {
  const existingService = await prisma.service.findUnique({ where: { id } });
  if (!existingService) throw new NotFoundError('Layanan tidak ditemukan');

  return prisma.service.update({
    where: { id },
    data,
  });
};

export const toggleServiceStatusAdmin = async (id, isActive) => {
  const existingService = await prisma.service.findUnique({ where: { id } });
  if (!existingService) throw new NotFoundError('Layanan tidak ditemukan');

  return prisma.service.update({
    where: { id },
    data: { isActive },
  });
};
