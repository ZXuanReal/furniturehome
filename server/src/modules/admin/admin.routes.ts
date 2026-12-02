import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database';
import { ORDER_STATUS, ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { hashPassword } from '../../utils/password';
import { recordActivityLog } from '../../utils/activityLogger';

export const publicSettingsRouter = Router();
publicSettingsRouter.get(
  '/',
  asyncHandler(async (_req: Request, res: Response) => {
    let settings = await prisma.storeSetting.findFirst();
    if (!settings) {
      settings = await prisma.storeSetting.create({ data: {} });
    }
    return sendSuccess(res, settings);
  })
);

export const adminRouter = Router();
adminRouter.use(authenticate, authorize(ROLES.ADMIN));

// 1. Dashboard Overview
adminRouter.get(
  '/dashboard',
  asyncHandler(async (_req: Request, res: Response) => {
    const [
      completedOrders,
      totalOrders,
      pendingOrders,
      totalProducts,
      totalCustomers,
      allVariants,
      ordersByStatus,
      recentOrders,
      topOrderItems,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { orderStatus: ORDER_STATUS.COMPLETED },
        select: { totalAmount: true, createdAt: true },
      }),
      prisma.order.count(),
      prisma.order.count({ where: { orderStatus: ORDER_STATUS.PENDING } }),
      prisma.product.count({ where: { status: { not: 'INACTIVE' } } }),
      prisma.user.count({ where: { role: { name: ROLES.CUSTOMER } } }),
      prisma.productVariant.findMany({
        where: { isActive: true },
        select: { stockQuantity: true, minStockLevel: true },
      }),
      prisma.order.groupBy({
        by: ['orderStatus'],
        _count: { id: true },
      }),
      prisma.order.findMany({
        take: 6,
        include: { customer: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.orderItem.groupBy({
        by: ['productName'],
        _sum: { quantity: true, subtotal: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
    ]);

    const totalRevenue = completedOrders.reduce(
      (sum, o) => sum + Number(o.totalAmount),
      0
    );
    const lowStockCount = allVariants.filter(
      (v) => v.stockQuantity <= v.minStockLevel
    ).length;
    const outOfStockCount = allVariants.filter((v) => v.stockQuantity === 0).length;

    // Build monthly revenue chart (last 6 months + current)
    const monthMap = new Map<string, number>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const label = `T${d.getMonth() + 1}/${d.getFullYear().toString().slice(-2)}`;
      monthMap.set(label, 0);
    }
    for (const o of completedOrders) {
      const d = new Date(o.createdAt);
      const label = `T${d.getMonth() + 1}/${d.getFullYear().toString().slice(-2)}`;
      if (monthMap.has(label)) {
        monthMap.set(label, (monthMap.get(label) ?? 0) + Number(o.totalAmount));
      }
    }

    return sendSuccess(res, {
      kpis: {
        totalRevenue,
        totalOrders,
        pendingOrders,
        completedOrdersCount: completedOrders.length,
        totalProducts,
        totalCustomers,
        lowStockCount,
        outOfStockCount,
      },
      revenueChart: Array.from(monthMap.entries()).map(([month, revenue]) => ({
        month,
        revenue,
      })),
      orderStatusChart: ordersByStatus.map((s) => ({
        status: s.orderStatus,
        count: s._count.id,
      })),
      topSellingProducts: topOrderItems.map((t) => ({
        productName: t.productName,
        totalSold: t._sum.quantity ?? 0,
        revenue: Number(t._sum.subtotal ?? 0),
      })),
      recentOrders,
    });
  })
);

// 2. Reports
adminRouter.get(
  '/reports',
  asyncHandler(async (_req: Request, res: Response) => {
    const [orders, categories, customers] = await Promise.all([
      prisma.order.findMany({
        include: {
          items: {
            include: {
              variant: {
                include: { product: { include: { category: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.category.findMany({ where: { parentId: null } }),
      prisma.user.findMany({
        where: { role: { name: ROLES.CUSTOMER } },
        include: {
          orders: {
            where: { orderStatus: ORDER_STATUS.COMPLETED },
            select: { totalAmount: true },
          },
        },
      }),
    ]);

    const categoryRevMap = new Map<string, number>();
    for (const c of categories) categoryRevMap.set(c.name, 0);

    for (const order of orders) {
      if (order.orderStatus !== ORDER_STATUS.COMPLETED) continue;
      for (const item of order.items) {
        const catName = item.variant?.product.category.name ?? 'Khác';
        categoryRevMap.set(catName, (categoryRevMap.get(catName) ?? 0) + Number(item.subtotal));
      }
    }

    const topCustomers = customers
      .map((c) => ({
        id: c.id.toString(),
        fullName: c.fullName,
        email: c.email,
        orderCount: c.orders.length,
        totalSpent: c.orders.reduce((s, o) => s + Number(o.totalAmount), 0),
      }))
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10);

    return sendSuccess(res, {
      revenueByCategory: Array.from(categoryRevMap.entries()).map(([category, revenue]) => ({
        category,
        revenue,
      })),
      topCustomers,
      summary: {
        totalOrders: orders.length,
        completedOrders: orders.filter((o) => o.orderStatus === ORDER_STATUS.COMPLETED).length,
        cancelledOrders: orders.filter((o) => o.orderStatus === ORDER_STATUS.CANCELLED).length,
      },
    });
  })
);

// 3. Users & Employees
adminRouter.get(
  '/users',
  asyncHandler(async (_req: Request, res: Response) => {
    const users = await prisma.user.findMany({
      include: {
        role: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(
      res,
      users.map((u) => ({
        id: u.id.toString(),
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        role: u.role.name,
        status: u.status,
        orderCount: u._count.orders,
        createdAt: u.createdAt,
      }))
    );
  })
);

adminRouter.patch(
  '/users/:id/status',
  validate(z.object({ status: z.enum(['ACTIVE', 'LOCKED']) })),
  asyncHandler(async (req: Request, res: Response) => {
    const uid = BigInt(String(req.params.id));
    if (uid.toString() === req.user!.userId) {
      throw ApiError.badRequest('Không thể tự khóa tài khoản của chính mình');
    }
    const updated = await prisma.user.update({
      where: { id: uid },
      data: { status: req.body.status },
    });
    await recordActivityLog({
      userId: BigInt(req.user!.userId),
      action: `USER_${req.body.status}`,
      entityType: 'USER',
      entityId: uid,
    });
    return sendSuccess(res, updated);
  })
);

adminRouter.get(
  '/employees',
  asyncHandler(async (_req: Request, res: Response) => {
    const employees = await prisma.employee.findMany({
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, status: true, role: true },
        },
      },
      orderBy: { id: 'desc' },
    });
    return sendSuccess(res, employees);
  })
);

adminRouter.post(
  '/employees',
  validate(
    z.object({
      fullName: z.string().trim().min(2),
      email: z.string().trim().email(),
      password: z.string().min(6),
      phone: z.string().trim().optional(),
      employeeCode: z.string().trim().min(2),
      position: z.string().trim().min(2),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.user.findUnique({
      where: { email: req.body.email.toLowerCase() },
    });
    if (existing) throw ApiError.conflict('Email đã tồn tại');

    const staffRole = await prisma.role.upsert({
      where: { name: ROLES.STAFF },
      update: {},
      create: { name: ROLES.STAFF, description: 'Nhân viên' },
    });

    const passwordHash = await hashPassword(req.body.password);
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          roleId: staffRole.id,
          fullName: req.body.fullName,
          email: req.body.email.toLowerCase(),
          passwordHash,
          phone: req.body.phone ?? null,
          status: 'ACTIVE',
        },
      });
      return tx.employee.create({
        data: {
          userId: user.id,
          employeeCode: req.body.employeeCode.toUpperCase(),
          position: req.body.position,
          hireDate: new Date(),
          status: 'ACTIVE',
        },
        include: { user: { select: { id: true, fullName: true, email: true, phone: true, status: true } } },
      });
    });

    await recordActivityLog({
      userId: BigInt(req.user!.userId),
      action: 'CREATE_EMPLOYEE',
      entityType: 'EMPLOYEE',
      entityId: created.id,
      newData: { employeeCode: created.employeeCode },
    });

    return sendSuccess(res, created, 201);
  })
);

adminRouter.put(
  '/employees/:id',
  validate(
    z.object({
      position: z.string().optional(),
      status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const eid = BigInt(String(req.params.id));
    const updated = await prisma.employee.update({
      where: { id: eid },
      data: req.body,
    });
    return sendSuccess(res, updated);
  })
);

// 4. Store Settings
adminRouter.get(
  '/settings',
  asyncHandler(async (_req: Request, res: Response) => {
    let settings = await prisma.storeSetting.findFirst();
    if (!settings) settings = await prisma.storeSetting.create({ data: {} });
    return sendSuccess(res, settings);
  })
);

adminRouter.put(
  '/settings',
  asyncHandler(async (req: Request, res: Response) => {
    let settings = await prisma.storeSetting.findFirst();
    if (!settings) {
      settings = await prisma.storeSetting.create({ data: req.body });
    } else {
      settings = await prisma.storeSetting.update({
        where: { id: settings.id },
        data: req.body,
      });
    }
    await recordActivityLog({
      userId: BigInt(req.user!.userId),
      action: 'UPDATE_STORE_SETTINGS',
      entityType: 'STORE_SETTING',
      entityId: settings.id,
    });
    return sendSuccess(res, settings);
  })
);

// 5. Activity Logs
adminRouter.get(
  '/activity-logs',
  asyncHandler(async (_req: Request, res: Response) => {
    const logs = await prisma.activityLog.findMany({
      take: 100,
      include: { user: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, logs);
  })
);
