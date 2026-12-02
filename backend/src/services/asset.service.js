import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
export async function listAssets(query) {
  const { search, status, type, page = 1, limit = 50 } = query || {};
  const where = {};
  if (status && status !== 'Todos') where.status = status;
  if (type && type !== 'Todos') where.type = type;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { location: { contains: search, mode: 'insensitive' } },
      { type: { contains: search, mode: 'insensitive' } }
    ];
  }
  const skip = (Number(page) - 1) * Number(limit);
  const [data, total] = await Promise.all([
    prisma.asset.findMany({ where, skip, take: Number(limit), orderBy: { createdAt: 'desc' } }),
    prisma.asset.count({ where })
  ]);
  return { data, total, totalPages: Math.ceil(total / Number(limit)) };
}
export async function createAsset(dados) { return prisma.asset.create({ data: dados }); }
export async function updateAsset(id, dados) { return prisma.asset.update({ where: { id }, data: dados }); }
export async function deleteAsset(id) { return prisma.asset.delete({ where: { id } }); }
