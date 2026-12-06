import { Router } from "express";
import { requireAuth, requireRole } from "../identity/auth.middleware.ts";
import {
  createTrain,
  deleteMyTrain,
  getAllPublicTrains,
  getMyTrainById,
  getMyTrains,
  updateMyTrain,
} from "./train.controller.ts";

export const publicTrainRouter = Router();
publicTrainRouter.get("/", getAllPublicTrains);

export const trainRouter = Router();

trainRouter.use(requireAuth, requireRole("operator"));

trainRouter.post("/", createTrain);
trainRouter.get("/", getMyTrains);
trainRouter.get("/:id", getMyTrainById);
trainRouter.patch("/:id", updateMyTrain);
trainRouter.delete("/:id", deleteMyTrain);
