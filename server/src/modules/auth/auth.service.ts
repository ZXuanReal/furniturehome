import crypto from 'crypto';
import { prisma } from '../../config/database';
import { ROLES, RoleType } from '../../constants/enums';
import { ApiError } from '../../utils/ApiError';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt';
import { comparePassword, hashPassword } from '../../utils/password';

function formatUserDto(user: {
  id: bigint;
  fullName: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  status: string;
  createdAt: Date;
  role: { name: string };
}) {
  return {
    id: user.id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    role: user.role.name as RoleType,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
  };
}

export const authService = {
  async register(input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });
    if (existing) {
      throw ApiError.conflict('Email đã được đăng ký trong hệ thống');
    }

    const customerRole = await prisma.role.upsert({
      where: { name: ROLES.CUSTOMER },
      update: {},
      create: { name: ROLES.CUSTOMER, description: 'Khách hàng' },
    });

    const passwordHash = await hashPassword(input.password);
    const user = await prisma.user.create({
      data: {
        roleId: customerRole.id,
        fullName: input.fullName,
        email: input.email.toLowerCase(),
        passwordHash,
        phone: input.phone ?? null,
        status: 'ACTIVE',
      },
      include: { role: true },
    });

    const jwtPayload = {
      userId: user.id.toString(),
      email: user.email,
      role: user.role.name as RoleType,
    };

    return {
      accessToken: signAccessToken(jwtPayload),
      refreshToken: signRefreshToken(jwtPayload),
      user: formatUserDto(user),
    };
  },

  async login(input: { email: string; password: string }) {
    const user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: { role: true },
    });

    if (!user) {
      throw ApiError.unauthorized('Email hoặc mật khẩu không chính xác');
    }

    if (user.status !== 'ACTIVE') {
      throw ApiError.forbidden('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên');
    }

    const valid = await comparePassword(input.password, user.passwordHash);
    if (!valid) {
      throw ApiError.unauthorized('Email hoặc mật khẩu không chính xác');
    }

    const jwtPayload = {
      userId: user.id.toString(),
      email: user.email,
      role: user.role.name as RoleType,
    };

    return {
      accessToken: signAccessToken(jwtPayload),
      refreshToken: signRefreshToken(jwtPayload),
      user: formatUserDto(user),
    };
  },

  async refresh(refreshToken?: string) {
    if (!refreshToken) {
      throw ApiError.unauthorized('Không tìm thấy refresh token');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized('Refresh token không hợp lệ hoặc đã hết hạn');
    }

    const user = await prisma.user.findUnique({
      where: { id: BigInt(decoded.userId) },
      include: { role: true },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw ApiError.unauthorized('Tài khoản không tồn tại hoặc đã bị khóa');
    }

    const jwtPayload = {
      userId: user.id.toString(),
      email: user.email,
      role: user.role.name as RoleType,
    };

    return {
      accessToken: signAccessToken(jwtPayload),
      refreshToken: signRefreshToken(jwtPayload),
      user: formatUserDto(user),
    };
  },

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: BigInt(userId) },
      include: { role: true, employee: true },
    });

    if (!user) {
      throw ApiError.notFound('Không tìm thấy tài khoản');
    }

    return {
      ...formatUserDto(user),
      employee: user.employee,
    };
  },

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return {
        message: 'Nếu email tồn tại, hướng dẫn khôi phục đã được tạo.',
      };
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry },
    });

    return {
      message: 'Mã khôi phục mật khẩu đã được tạo (hiệu lực 30 phút).',
      demoResetToken: resetToken,
    };
  },

  async resetPassword(token: string, newPassword: string) {
    const user = await prisma.user.findFirst({
      where: {
        resetToken: token,
        resetTokenExpiry: { gt: new Date() },
      },
    });

    if (!user) {
      throw ApiError.badRequest('Mã khôi phục không hợp lệ hoặc đã hết hạn');
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    return { message: 'Đặt lại mật khẩu thành công' };
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: BigInt(userId) } });
    if (!user) {
      throw ApiError.notFound('Không tìm thấy tài khoản');
    }

    const match = await comparePassword(currentPassword, user.passwordHash);
    if (!match) {
      throw ApiError.badRequest('Mật khẩu hiện tại không chính xác');
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return { message: 'Đổi mật khẩu thành công' };
  },
};
