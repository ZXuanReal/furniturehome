import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { slugify } from '../../utils/generateOrderCode';
import { recordActivityLog } from '../../utils/activityLogger';

export const catalogService = {
  async listCategories(includeInactive = false) {
    const all = await prisma.category.findMany({
      where: includeInactive ? {} : { isActive: true },
      include: { _count: { select: { products: true } } },
      orderBy: [{ parentId: 'asc' }, { name: 'asc' }],
    });

    type CatNode = (typeof all)[number] & { children: CatNode[] };
    const map = new Map<string, CatNode>();
    for (const c of all) {
      map.set(c.id.toString(), { ...c, children: [] });
    }

    const roots: CatNode[] = [];
    for (const node of map.values()) {
      if (node.parentId && map.has(node.parentId.toString())) {
        map.get(node.parentId.toString())!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    return { tree: roots, flat: all };
  },

  async createCategory(
    data: {
      parentId?: string | null;
      name: string;
      slug?: string;
      description?: string | null;
      image?: string | null;
      isActive?: boolean;
    },
    actorId: string
  ) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);
    const created = await prisma.category.create({
      data: {
        parentId: data.parentId ? BigInt(data.parentId) : null,
        name: data.name,
        slug,
        description: data.description ?? null,
        image: data.image ?? null,
        isActive: data.isActive ?? true,
      },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'CREATE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: created.id,
      newData: created,
    });
    return created;
  },

  async updateCategory(
    id: string,
    data: {
      parentId?: string | null;
      name?: string;
      slug?: string;
      description?: string | null;
      image?: string | null;
      isActive?: boolean;
    },
    actorId: string
  ) {
    const cid = BigInt(id);
    if (data.parentId && BigInt(data.parentId) === cid) {
      throw ApiError.badRequest('Danh mục cha không thể là chính nó');
    }
    const existing = await prisma.category.findUnique({ where: { id: cid } });
    if (!existing) throw ApiError.notFound('Không tìm thấy danh mục');

    const updated = await prisma.category.update({
      where: { id: cid },
      data: {
        ...(data.parentId !== undefined
          ? { parentId: data.parentId ? BigInt(data.parentId) : null }
          : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: slugify(data.slug) } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.image !== undefined ? { image: data.image } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'UPDATE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: cid,
      oldData: existing,
      newData: updated,
    });
    return updated;
  },

  async deleteCategory(id: string, actorId: string) {
    const cid = BigInt(id);
    const productCount = await prisma.product.count({ where: { categoryId: cid } });
    if (productCount > 0) {
      const archived = await prisma.category.update({
        where: { id: cid },
        data: { isActive: false },
      });
      await recordActivityLog({
        userId: BigInt(actorId),
        action: 'ARCHIVE_CATEGORY',
        entityType: 'CATEGORY',
        entityId: cid,
      });
      return { archived: true, category: archived };
    }
    await prisma.category.delete({ where: { id: cid } });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'DELETE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: cid,
    });
    return { deleted: true };
  },

  async listBrands(includeInactive = false) {
    return prisma.brand.findMany({
      where: includeInactive ? {} : { isActive: true },
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
  },

  async createBrand(
    data: { name: string; slug?: string; logo?: string | null; description?: string | null; isActive?: boolean },
    actorId: string
  ) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);
    const created = await prisma.brand.create({
      data: {
        name: data.name,
        slug,
        logo: data.logo ?? null,
        description: data.description ?? null,
        isActive: data.isActive ?? true,
      },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'CREATE_BRAND',
      entityType: 'BRAND',
      entityId: created.id,
      newData: created,
    });
    return created;
  },

  async updateBrand(
    id: string,
    data: { name?: string; slug?: string; logo?: string | null; description?: string | null; isActive?: boolean },
    actorId: string
  ) {
    const bid = BigInt(id);
    const updated = await prisma.brand.update({
      where: { id: bid },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: slugify(data.slug) } : {}),
        ...(data.logo !== undefined ? { logo: data.logo } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'UPDATE_BRAND',
      entityType: 'BRAND',
      entityId: bid,
      newData: updated,
    });
    return updated;
  },

  async deleteBrand(id: string) {
    const bid = BigInt(id);
    const productCount = await prisma.product.count({ where: { brandId: bid } });
    if (productCount > 0) {
      return prisma.brand.update({ where: { id: bid }, data: { isActive: false } });
    }
    return prisma.brand.delete({ where: { id: bid } });
  },

  async listStyles() {
    return prisma.style.findMany({
      include: { _count: { select: { productStyles: true } } },
      orderBy: { name: 'asc' },
    });
  },

  async createStyle(
    data: { name: string; slug?: string; description?: string | null; image?: string | null },
    actorId: string
  ) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);
    const created = await prisma.style.create({
      data: {
        name: data.name,
        slug,
        description: data.description ?? null,
        image: data.image ?? null,
      },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'CREATE_STYLE',
      entityType: 'STYLE',
      entityId: created.id,
      newData: created,
    });
    return created;
  },

  async updateStyle(
    id: string,
    data: { name?: string; slug?: string; description?: string | null; image?: string | null },
    actorId: string
  ) {
    const sid = BigInt(id);
    const updated = await prisma.style.update({
      where: { id: sid },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: slugify(data.slug) } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.image !== undefined ? { image: data.image } : {}),
      },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'UPDATE_STYLE',
      entityType: 'STYLE',
      entityId: sid,
      newData: updated,
    });
    return updated;
  },

  async deleteStyle(id: string) {
    return prisma.style.delete({ where: { id: BigInt(id) } });
  },
};
