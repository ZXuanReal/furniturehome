import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';

export const userService = {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: BigInt(userId) },
      include: { role: true, employee: true },
    });
    if (!user) throw ApiError.notFound('Không tìm thấy người dùng');

    return {
      id: user.id.toString(),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role.name,
      status: user.status,
      createdAt: user.createdAt,
      employee: user.employee,
    };
  },

  async updateProfile(
    userId: string,
    data: { fullName?: string; phone?: string | null; avatar?: string | null }
  ) {
    const updated = await prisma.user.update({
      where: { id: BigInt(userId) },
      data,
      include: { role: true },
    });

    return {
      id: updated.id.toString(),
      fullName: updated.fullName,
      email: updated.email,
      phone: updated.phone,
      avatar: updated.avatar,
      role: updated.role.name,
      status: updated.status,
      createdAt: updated.createdAt,
    };
  },

  async listAddresses(userId: string) {
    return prisma.address.findMany({
      where: { userId: BigInt(userId) },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  },

  async createAddress(
    userId: string,
    data: {
      recipientName: string;
      phone: string;
      province: string;
      district: string;
      ward: string;
      streetAddress: string;
      isDefault?: boolean;
    }
  ) {
    const uid = BigInt(userId);
    const existingCount = await prisma.address.count({ where: { userId: uid } });
    const shouldBeDefault = data.isDefault || existingCount === 0;

    return prisma.$transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId: uid },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: {
          ...data,
          userId: uid,
          isDefault: shouldBeDefault,
        },
      });
    });
  },

  async updateAddress(
    userId: string,
    addressId: string,
    data: {
      recipientName?: string;
      phone?: string;
      province?: string;
      district?: string;
      ward?: string;
      streetAddress?: string;
      isDefault?: boolean;
    }
  ) {
    const uid = BigInt(userId);
    const aid = BigInt(addressId);
    const existing = await prisma.address.findFirst({
      where: { id: aid, userId: uid },
    });
    if (!existing) throw ApiError.notFound('Không tìm thấy địa chỉ');

    return prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({
          where: { userId: uid },
          data: { isDefault: false },
        });
      }
      return tx.address.update({
        where: { id: aid },
        data,
      });
    });
  },

  async deleteAddress(userId: string, addressId: string) {
    const uid = BigInt(userId);
    const aid = BigInt(addressId);
    const existing = await prisma.address.findFirst({
      where: { id: aid, userId: uid },
    });
    if (!existing) throw ApiError.notFound('Không tìm thấy địa chỉ');

    await prisma.address.delete({ where: { id: aid } });
    return { message: 'Đã xóa địa chỉ giao hàng' };
  },
};
