import prisma from '../../common/database.js';

export const getAllServices = async (activeOnly = true) => {
  const where = activeOnly ? { isActive: true } : {};
  return prisma.service.findMany({
    where,
    orderBy: { name: 'asc' },
  });
};

export const getServiceBySlug = async (slug) => {
  return prisma.service.findUnique({ where: { slug } });
};

export const getServiceById = async (id) => {
  return prisma.service.findUnique({ where: { id } });
};
