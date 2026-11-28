import { Request, Response, Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { authenticate } from "../../middleware/auth";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();
router.use(authenticate);

const uid = (req: Request): string => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
};

const select = { id: true, action: true, ip: true, userAgent: true, metadata: true, createdAt: true } as const;

// Apni recent account activity (Settings me dikhane ke liye)
router.get(
  "/mine",
  asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.auditLog.findMany({
      where: { userId: uid(req) },
      orderBy: { createdAt: "desc" },
      take: 30,
      select,
    });
    res.status(200).json({ success: true, data: { items } });
  }),
);

const adminQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  action: z.string().trim().max(40).optional(),
  email: z.string().trim().max(100).optional(),
});

// Sirf admin: poore system ka audit log
router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const me = await prisma.user.findUnique({ where: { id: uid(req) }, select: { role: true } });
    if (me?.role !== "ADMIN") throw new ApiError(403, "Admin access required");
    const q = adminQuery.safeParse(req.query);
    if (!q.success) throw new ApiError(400, "Invalid query");

    let userFilter: { userId?: string } = {};
    if (q.data.email) {
      const u = await prisma.user.findFirst({ where: { email: q.data.email.toLowerCase() }, select: { id: true } });
      userFilter = { userId: u?.id ?? "none" };
    }
    const where = { ...userFilter, ...(q.data.action ? { action: q.data.action } : {}) };
    const [total, rows] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (q.data.page - 1) * q.data.limit,
        take: q.data.limit,
        select: { ...select, userId: true },
      }),
    ]);
    const ids = [...new Set(rows.map((r) => r.userId).filter((x): x is string => Boolean(x)))];
    const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, email: true } });
    const byId = new Map(users.map((u) => [u.id, u]));
    const items = rows.map((r) => ({ ...r, user: r.userId ? (byId.get(r.userId) ?? null) : null }));
    res.status(200).json({
      success: true,
      data: { items, pagination: { page: q.data.page, limit: q.data.limit, total, totalPages: Math.max(1, Math.ceil(total / q.data.limit)) } },
    });
  }),
);

export default router;
