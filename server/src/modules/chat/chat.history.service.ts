import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';

const DEFAULT_SESSION_TITLE = 'Cuộc trò chuyện mới';

function buildAutoTitle(firstMessage: string): string {
  const cleaned = firstMessage.replace(/\s+/g, ' ').trim();
  if (!cleaned) return DEFAULT_SESSION_TITLE;
  return cleaned.length > 60 ? `${cleaned.slice(0, 60).trim()}...` : cleaned;
}

export const chatHistoryService = {
  async listSessions(userId: string) {
    return prisma.chatSession.findMany({
      where: { userId: BigInt(userId) },
      orderBy: { updatedAt: 'desc' },
      take: 20,
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    });
  },

  async createSession(userId: string, title?: string) {
    return prisma.chatSession.create({
      data: {
        userId: BigInt(userId),
        title: title?.trim() || DEFAULT_SESSION_TITLE,
      },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  async getSessionMessages(userId: string, sessionId: string) {
    const session = await prisma.chatSession.findFirst({
      where: {
        id: BigInt(sessionId),
        userId: BigInt(userId),
      },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!session) {
      throw ApiError.notFound('Không tìm thấy đoạn hội thoại');
    }

    const messages = await prisma.chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        role: true,
        text: true,
        suggestedProducts: true,
        coupons: true,
        actions: true,
        createdAt: true,
      },
    });

    return { session, messages };
  },

  async deleteSession(userId: string, sessionId: string) {
    const session = await prisma.chatSession.findFirst({
      where: {
        id: BigInt(sessionId),
        userId: BigInt(userId),
      },
      select: { id: true },
    });

    if (!session) {
      throw ApiError.notFound('Không tìm thấy đoạn hội thoại');
    }

    await prisma.chatSession.delete({
      where: { id: session.id },
    });

    return { deleted: true, id: sessionId };
  },

  async getRecentHistory(
    userId: string,
    sessionId: string,
    limit = 10
  ): Promise<Array<{ role: 'user' | 'model'; text: string }>> {
    const session = await prisma.chatSession.findFirst({
      where: {
        id: BigInt(sessionId),
        userId: BigInt(userId),
      },
      select: { id: true },
    });

    if (!session) {
      throw ApiError.notFound('Không tìm thấy đoạn hội thoại');
    }

    const rows = await prisma.chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { role: true, text: true },
    });

    return rows
      .reverse()
      .map((r) => ({
        role: r.role === 'model' ? 'model' : 'user',
        text: r.text,
      }));
  },

  async persistTurn(
    userId: string,
    params: {
      sessionId?: string;
      userText: string;
      reply: string;
      suggestedProducts: unknown[];
      coupons: unknown[];
      actions: unknown[];
    }
  ): Promise<string | undefined> {
    const uid = BigInt(userId);
    const autoTitle = buildAutoTitle(params.userText);

    return prisma.$transaction(async (tx) => {
      const userExists = await tx.user.findUnique({
        where: { id: uid },
        select: { id: true },
      });
      if (!userExists) {
        return undefined;
      }

      let targetSessionId: bigint;

      if (params.sessionId) {
        const existing = await tx.chatSession.findFirst({
          where: { id: BigInt(params.sessionId), userId: uid },
          select: { id: true, title: true },
        });
        if (!existing) {
          throw ApiError.notFound('Không tìm thấy đoạn hội thoại');
        }
        targetSessionId = existing.id;

        if (existing.title === DEFAULT_SESSION_TITLE) {
          await tx.chatSession.update({
            where: { id: existing.id },
            data: { title: autoTitle },
          });
        } else {
          await tx.chatSession.update({
            where: { id: existing.id },
            data: { updatedAt: new Date() },
          });
        }
      } else {
        const created = await tx.chatSession.create({
          data: {
            userId: uid,
            title: autoTitle,
          },
          select: { id: true },
        });
        targetSessionId = created.id;
      }

      await tx.chatMessage.createMany({
        data: [
          {
            sessionId: targetSessionId,
            role: 'user',
            text: params.userText,
          },
          {
            sessionId: targetSessionId,
            role: 'model',
            text: params.reply,
            suggestedProducts: params.suggestedProducts as Prisma.InputJsonValue,
            coupons: params.coupons as Prisma.InputJsonValue,
            actions: params.actions as Prisma.InputJsonValue,
          },
        ],
      });

      return targetSessionId.toString();
    });
  },
};
