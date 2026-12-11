import "dotenv/config";
import { Server } from "socket.io";
import { redisSubscriber } from "./config/redis.js";

import { createServer } from "node:http";
import app from "./app.js";

const PORT = Number(process.env.PORT) || 5000;

const http = createServer(app);

const io = new Server(http, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);
});

redisSubscriber.subscribe("checkbox:updated");

redisSubscriber.on("message", (channel, message) => {
  if (channel === "checkbox:updated") {
    const data = JSON.parse(message);

    io.emit("checkbox:updated", data);
  }
});

http.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
