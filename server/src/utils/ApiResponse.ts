import { Response } from 'express';

/**
 * Recursively converts BigInt to string and Prisma Decimal-like objects to number
 * so JSON responses strictly conform to OpenAPI schemas without TypeError.
 */
export function serializeData<T>(value: T): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => serializeData(item));
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (
      typeof (obj as { toNumber?: () => number }).toNumber === 'function' &&
      's' in obj &&
      'e' in obj &&
      'd' in obj
    ) {
      return (obj as { toNumber: () => number }).toNumber();
    }

    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(obj)) {
      result[key] = serializeData(val);
    }
    return result;
  }

  return value;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: Record<string, unknown>
) {
  const payload: Record<string, unknown> = {
    success: true,
    data: serializeData(data),
  };
  if (meta) {
    payload.meta = serializeData(meta);
  }
  return res.status(statusCode).json(payload);
}
