import type { Request, Response } from "express";
import type { AuthContext } from "../identity/auth.middleware.ts";
import { isValidTrainStatus, type TrainStatus } from "./train.model.ts";
import {
  TrainServiceError,
  createTrain as createTrainService,
  deleteOperatorTrain,
  getOperatorTrainById,
  listAllTrains,
  listOperatorTrains,
  updateOperatorTrain,
  type UpdateTrainInput,
} from "./train.service.ts";

const TRAIN_NUMBER_PATTERN = /^[A-Z0-9]{1,20}$/;

type ValidationDetail = {
  field: string;
  message: string;
};

function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: ValidationDetail[]
): void {
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
    },
  });
}

function handleControllerError(res: Response, error: unknown): void {
  if (error instanceof TrainServiceError) {
    sendError(res, error.statusCode, error.code, error.message);
    return;
  }

  console.error("Train controller error:", error);
  sendError(res, 500, "INTERNAL_ERROR", "Unable to process train request.");
}

function getAuthContext(res: Response): AuthContext | null {
  const authContext = res.locals.auth as AuthContext | undefined;
  if (!authContext) {
    sendError(res, 401, "UNAUTHORIZED", "Authentication required.");
    return null;
  }
  return authContext;
}

function validateTrainNumber(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim().toUpperCase();
  return TRAIN_NUMBER_PATTERN.test(normalized) ? normalized : null;
}

function validateTrainName(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length >= 1 && trimmed.length <= 120 ? trimmed : null;
}

export async function createTrain(req: Request, res: Response): Promise<void> {
  const authContext = getAuthContext(res);
  if (!authContext) {
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const details: ValidationDetail[] = [];

  const number = validateTrainNumber(body.number);
  if (!number) {
    details.push({
      field: "number",
      message:
        "Train number must be 1 to 20 uppercase letters or numbers without spaces.",
    });
  }

  const name = validateTrainName(body.name);
  if (!name) {
    details.push({
      field: "name",
      message: "Train name must be between 1 and 120 characters.",
    });
  }

  let status: TrainStatus = "active";
  if (body.status !== undefined) {
    if (!isValidTrainStatus(body.status)) {
      details.push({
        field: "status",
        message: "Status must be 'active' or 'inactive'.",
      });
    } else {
      status = body.status;
    }
  }

  if (details.length > 0 || !number || !name) {
    sendError(res, 400, "VALIDATION_ERROR", "Invalid train input.", details);
    return;
  }

  try {
    const train = await createTrainService({
      operatorId: authContext.userId,
      number,
      name,
      status,
    });

    res.status(201).json({
      success: true,
      data: train,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}

function getTodayInDhaka(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function getAllPublicTrains(
  req: Request,
  res: Response
): Promise<void> {
  const rawFrom =
    typeof req.query.from === "string"
      ? req.query.from.trim().toUpperCase()
      : undefined;
  const rawTo =
    typeof req.query.to === "string"
      ? req.query.to.trim().toUpperCase()
      : undefined;
  const rawDate =
    typeof req.query.date === "string" ? req.query.date.trim() : undefined;
  const rawPassengers =
    typeof req.query.passengers === "string"
      ? req.query.passengers.trim()
      : undefined;

  const details: ValidationDetail[] = [];

  if (rawFrom && rawTo && rawFrom === rawTo) {
    details.push({
      field: "to",
      message: "Origin and destination stations cannot be identical.",
    });
  }

  if (rawDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      details.push({
        field: "date",
        message: "Date must be in YYYY-MM-DD format.",
      });
    } else if (rawDate < getTodayInDhaka()) {
      details.push({
        field: "date",
        message: "Search date cannot be in the past.",
      });
    }
  }

  let passengers: number | undefined;
  if (rawPassengers) {
    const parsed = Number.parseInt(rawPassengers, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100) {
      details.push({
        field: "passengers",
        message: "Passengers must be between 1 and 100.",
      });
    } else {
      passengers = parsed;
    }
  }

  if (details.length > 0) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      details[0]?.message ?? "Invalid search parameters.",
      details
    );
    return;
  }

  try {
    const trains = await listAllTrains({
      from: rawFrom,
      to: rawTo,
      date: rawDate,
      passengers,
    });
    res.status(200).json({
      success: true,
      data: trains,
      meta: {
        total: trains.length,
      },
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}

export async function getMyTrains(req: Request, res: Response): Promise<void> {
  const authContext = getAuthContext(res);
  if (!authContext) {
    return;
  }

  let statusFilter: TrainStatus | undefined;
  if (typeof req.query.status === "string" && req.query.status.length > 0) {
    if (!isValidTrainStatus(req.query.status)) {
      sendError(res, 400, "VALIDATION_ERROR", "Invalid status filter.", [
        { field: "status", message: "Status must be 'active' or 'inactive'." },
      ]);
      return;
    }
    statusFilter = req.query.status;
  }

  try {
    const trains = await listOperatorTrains(authContext.userId, statusFilter);
    res.status(200).json({
      success: true,
      data: trains,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}

export async function getMyTrainById(
  req: Request,
  res: Response
): Promise<void> {
  const authContext = getAuthContext(res);
  if (!authContext) {
    return;
  }

  const trainId = req.params.id;
  if (!trainId || typeof trainId !== "string") {
    sendError(res, 400, "VALIDATION_ERROR", "Train ID is required.");
    return;
  }

  try {
    const train = await getOperatorTrainById(trainId, authContext.userId);
    res.status(200).json({
      success: true,
      data: train,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}

export async function updateMyTrain(
  req: Request,
  res: Response
): Promise<void> {
  const authContext = getAuthContext(res);
  if (!authContext) {
    return;
  }

  const trainId = req.params.id;
  if (!trainId || typeof trainId !== "string") {
    sendError(res, 400, "VALIDATION_ERROR", "Train ID is required.");
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const details: ValidationDetail[] = [];
  const patch: UpdateTrainInput = {};

  if (body.number !== undefined) {
    const number = validateTrainNumber(body.number);
    if (!number) {
      details.push({
        field: "number",
        message:
          "Train number must be 1 to 20 uppercase letters or numbers without spaces.",
      });
    } else {
      patch.number = number;
    }
  }

  if (body.name !== undefined) {
    const name = validateTrainName(body.name);
    if (!name) {
      details.push({
        field: "name",
        message: "Train name must be between 1 and 120 characters.",
      });
    } else {
      patch.name = name;
    }
  }

  if (body.status !== undefined) {
    if (!isValidTrainStatus(body.status)) {
      details.push({
        field: "status",
        message: "Status must be 'active' or 'inactive'.",
      });
    } else {
      patch.status = body.status;
    }
  }

  if (details.length > 0) {
    sendError(res, 400, "VALIDATION_ERROR", "Invalid train update.", details);
    return;
  }

  if (
    patch.number === undefined &&
    patch.name === undefined &&
    patch.status === undefined
  ) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Provide at least one field to update (number, name, or status)."
    );
    return;
  }

  try {
    const updated = await updateOperatorTrain(
      trainId,
      authContext.userId,
      patch
    );
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}

export async function deleteMyTrain(
  req: Request,
  res: Response
): Promise<void> {
  const authContext = getAuthContext(res);
  if (!authContext) {
    return;
  }

  const trainId = req.params.id;
  if (!trainId || typeof trainId !== "string") {
    sendError(res, 400, "VALIDATION_ERROR", "Train ID is required.");
    return;
  }

  try {
    await deleteOperatorTrain(trainId, authContext.userId);
    res.status(200).json({
      success: true,
      data: { message: "Train deleted successfully." },
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}
