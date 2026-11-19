import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";
import { ApiError } from "../utils/ApiError";

// Request body ko schema se check karta hai. Sahi ho to cleaned data req.body mein daal deta hai
export const validate =
  (schema: ZodType) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      next(new ApiError(400, "Validation failed", details));
      return;
    }

    req.body = result.data;
    next();
  };