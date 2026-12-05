import "dotenv/config";

import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import { toNodeHandler } from "better-auth/node";

import { auth } from "./modules/identity/auth.ts";
import router from "./routes/index.ts";

const app: Express = express();
const clientUrl = process.env.CLIENT_URL ?? "http://localhost:3000";

app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  })
);

// Better Auth must receive the raw request stream, so mount it before express.json().
app.all("/api/auth/{*any}", toNodeHandler(auth));

app.use(express.json({ limit: "1mb" }));

app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello Rail Buddy!");
});

export default app;
