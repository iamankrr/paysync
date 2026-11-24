import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { verifyAccessToken } from "../../utils/jwt";

let io: Server | null = null;

// Har user ka apna room: "user:<id>". Ek user ke kai tabs ek saath update hote hain
export const roomOf = (userId: string) => `user:${userId}`;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, { cors: { origin: env.CLIENT_URL } });

  // Handshake par JWT check. Galat/expired token ya suspended user connect nahi ho sakta
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== "string" || !token) throw new Error("no token");
      const { userId, tokenVersion } = verifyAccessToken(token);
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, status: true, tokenVersion: true } });
      if (!user || user.status !== "ACTIVE" || user.tokenVersion !== tokenVersion) throw new Error("inactive");
      socket.data.userId = user.id;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    void socket.join(roomOf(socket.data.userId as string));
  });

  return io;
}

// Socket init na hua ho (tests) to chup-chaap skip
export function emitToUser(userId: string, event: string, payload: unknown): void {
  io?.to(roomOf(userId)).emit(event, payload);
}
