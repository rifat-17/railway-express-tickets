import { Router } from "express";
import { requireAuth, requireRole } from "../identity/auth.middleware.ts";
import {
  createTrain,
  deleteMyTrain,
  getMyTrainById,
  getMyTrains,
  updateMyTrain,
} from "./train.controller.ts";

export const trainRouter = Router();

trainRouter.use(requireAuth, requireRole("operator"));

trainRouter.post("/", createTrain);
trainRouter.get("/", getMyTrains);
trainRouter.get("/:id", getMyTrainById);
trainRouter.patch("/:id", updateMyTrain);
trainRouter.delete("/:id", deleteMyTrain);
