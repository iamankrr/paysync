import http from "http";
import app from "./app";
import { env } from "./config/env";
import { initSocket } from "./modules/notifications/socket";

// Express + Socket.IO ek hi port par
const httpServer = http.createServer(app);
initSocket(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`🚀 PaySync server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
