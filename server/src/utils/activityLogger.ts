import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { serializeData } from './ApiResponse';

interface LogParams {
  userId: bigint;
  action: string;
  entityType: string;
  entityId?: bigint | null;
  oldData?: unknown;
  newData?: unknown;
  ipAddress?: string;
}

export async function recordActivityLog(
  params: LogParams,
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma;
  try {
    await client.activityLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        oldData: params.oldData
          ? (serializeData(params.oldData) as Prisma.InputJsonValue)
          : undefined,
        newData: params.newData
          ? (serializeData(params.newData) as Prisma.InputJsonValue)
          : undefined,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error('Failed to record activity log:', err);
  }
}
