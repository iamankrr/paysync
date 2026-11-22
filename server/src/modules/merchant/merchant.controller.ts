import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { parseOrThrow } from "../../utils/parse";
import {
  createMerchantProfile,
  getMerchantProfileByUserId,
  getMerchantProfileById,
  updateMerchantProfile,
  createQrCode,
  getQrCodesByMerchantId,
  getQrCodeByCode,
  updateQrCodeStatus,
  createPaymentLink as createPaymentLinkModel,
  getPaymentLinksByMerchantId,
  getPaymentLinkByToken,
  updatePaymentLinkStatus as updatePaymentLinkStatusModel,
  getSettlementsByMerchantId,
  createSettlement,
  getMerchantStats,
} from "./merchant.model";
import { prisma } from "../../config/prisma";

const createProfileSchema = z.object({
  businessName: z.string().min(2).max(100),
  businessType: z.string().min(2).max(50),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/).optional(),
  address: z.string().min(5).max(200),
  city: z.string().min(2).max(50),
  state: z.string().min(2).max(50),
  pincode: z.string().regex(/^[0-9]{6}$/),
  phone: z.string().regex(/^[0-9]{10}$/),
  email: z.string().email(),
  website: z.string().url().optional(),
});

const updateProfileSchema = z.object({
  businessName: z.string().min(2).max(100).optional(),
  businessType: z.string().min(2).max(50).optional(),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/).optional(),
  address: z.string().min(5).max(200).optional(),
  city: z.string().min(2).max(50).optional(),
  state: z.string().min(2).max(50).optional(),
  pincode: z.string().regex(/^[0-9]{6}$/).optional(),
  phone: z.string().regex(/^[0-9]{10}$/).optional(),
  email: z.string().email().optional(),
  website: z.string().url().optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "PENDING_VERIFICATION"]).optional(),
});

const createQrSchema = z.object({
  amount: z.number().positive().max(1000000).optional(),
  description: z.string().max(200).optional(),
  expiresAt: z.string().datetime().optional(),
});

const createPaymentLinkSchema = z.object({
  amount: z.number().positive().max(1000000),
  description: z.string().min(2).max(200),
  expiresAt: z.string().datetime().optional(),
  customerEmail: z.string().email().optional(),
  customerPhone: z.string().regex(/^[0-9]{10}$/).optional(),
  redirectUrl: z.string().url().optional(),
});

const updateQrStatusSchema = z.object({
  status: z.enum(["ACTIVE", "PAUSED", "EXPIRED"]),
});

const updateLinkStatusSchema = z.object({
  status: z.enum(["ACTIVE", "PAUSED", "EXPIRED", "COMPLETED"]),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const createProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const existing = await getMerchantProfileByUserId(req.user.id);
  if (existing) throw new ApiError(400, "Merchant profile already exists");

  const data = parseOrThrow(createProfileSchema, req.body);
  const profile = await createMerchantProfile({ ...data, userId: req.user.id });

  // Update user role to MERCHANT
  await prisma.user.update({ where: { id: req.user.id }, data: { role: "MERCHANT" } });

  res.status(201).json({ success: true, data: profile });
});

export const getMyProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const stats = await getMerchantStats(profile.id);
  res.status(200).json({ success: true, data: { ...profile, stats } });
});

export const getProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  if (req.user.role !== "ADMIN") throw new ApiError(403, "Admin access required");

  const id = req.params.id as string;
  const profile = await getMerchantProfileById(id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const stats = await getMerchantStats(profile.id);
  res.status(200).json({ success: true, data: { ...profile, stats } });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const data = parseOrThrow(updateProfileSchema, req.body);
  const updated = await updateMerchantProfile(profile.id, data);
  res.status(200).json({ success: true, data: updated });
});

export const createQr = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const data = parseOrThrow(createQrSchema, req.body);
  const qr = await createQrCode({
    merchantId: profile.id,
    amount: data.amount,
    description: data.description,
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
  });

  res.status(201).json({ success: true, data: qr });
});

export const listQrCodes = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const qrCodes = await getQrCodesByMerchantId(profile.id);
  res.status(200).json({ success: true, data: qrCodes });
});

export const getQrCode = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const code = req.params.code as string;
  const qr = await getQrCodeByCode(code);
  if (!qr || qr.merchantId !== profile.id) throw new ApiError(404, "QR code not found");

  res.status(200).json({ success: true, data: qr });
});

export const updateQrStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const id = req.params.id as string;
  const data = parseOrThrow(updateQrStatusSchema, req.body);
  const qr = await updateQrCodeStatus(id, data.status);
  if (qr.merchantId !== profile.id) throw new ApiError(403, "Not authorized");

  res.status(200).json({ success: true, data: qr });
});

export const createPaymentLink = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const data = parseOrThrow(createPaymentLinkSchema, req.body);
  const link = await createPaymentLinkModel({
    merchantId: profile.id,
    amount: data.amount,
    description: data.description,
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    redirectUrl: data.redirectUrl,
  });

  res.status(201).json({ success: true, data: link });
});

export const listPaymentLinks = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const { page, limit } = parseOrThrow(paginationSchema, req.query);
  const result = await getPaymentLinksByMerchantId(profile.id, page, limit);
  res.status(200).json({ success: true, data: result });
});

export const getPaymentLink = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const token = req.params.token as string;
  const link = await getPaymentLinkByToken(token);
  if (!link || link.merchantId !== profile.id) throw new ApiError(404, "Payment link not found");

  res.status(200).json({ success: true, data: link });
});

export const updatePaymentLinkStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const id = req.params.id as string;
  const data = parseOrThrow(updateLinkStatusSchema, req.body);
  const link = await updatePaymentLinkStatusModel(id, data.status);
  if (link.merchantId !== profile.id) throw new ApiError(403, "Not authorized");

  res.status(200).json({ success: true, data: link });
});

export const listSettlements = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const { page, limit } = parseOrThrow(paginationSchema, req.query);
  const result = await getSettlementsByMerchantId(profile.id, page, limit);
  res.status(200).json({ success: true, data: result });
});

export const getStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");

  const profile = await getMerchantProfileByUserId(req.user.id);
  if (!profile) throw new ApiError(404, "Merchant profile not found");

  const stats = await getMerchantStats(profile.id);
  res.status(200).json({ success: true, data: stats });
});

// Public endpoint for payment link access (no auth required)
export const getPublicPaymentLink = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const token = req.params.token as string;
  const link = await getPaymentLinkByToken(token);
  if (!link) throw new ApiError(404, "Payment link not found");
  if (link.status !== "ACTIVE") throw new ApiError(400, "Payment link is not active");
  if (link.expiresAt && new Date(link.expiresAt) < new Date()) throw new ApiError(400, "Payment link has expired");

  res.status(200).json({
    success: true,
    data: {
      amount: link.amount.toNumber(),
      description: link.description,
      merchantName: link.merchant?.businessName || "Merchant",
    }
  });
});