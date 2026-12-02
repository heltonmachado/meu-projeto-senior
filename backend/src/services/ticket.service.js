import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
export async function listTickets(userId, query) {
  const { search, status, page = 1, limit = 50 } = query || {};
  const where = {};
  if (status && status !== 'Todos') where.status = status;
  if (search) where.title = { contains: search, mode: 'insensitive' };
  const skip = (Number(page) - 1) * Number(limit);
  const [data, total] = await Promise.all([
    prisma.ticket.findMany({ where, skip, take: Number(limit), orderBy: { createdAt: 'desc' } }),
    prisma.ticket.count({ where })
  ]);
  return { data, total, totalPages: Math.ceil(total / Number(limit)) };
}
export async function createTicket(dados) { return prisma.ticket.create({ data: dados }); }
export async function updateTicket(id, dados) { return prisma.ticket.update({ where: { id }, data: dados }); }
export async function deleteTicket(id) { return prisma.ticket.delete({ where: { id } }); }
