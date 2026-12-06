import { MongoServerError, ObjectId, type Filter } from "mongodb";
import {
  trainCollection,
  toTrainDTO,
  type ITrain,
  type TrainDTO,
  type TrainStatus,
} from "./train.model.ts";

export class TrainServiceError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export type CreateTrainInput = {
  operatorId: string;
  number: string;
  name: string;
  status: TrainStatus;
};

export type UpdateTrainInput = {
  number?: string;
  name?: string;
  status?: TrainStatus;
};

function toOperatorId(userId: string): ObjectId | string {
  return ObjectId.isValid(userId) ? new ObjectId(userId) : userId;
}

function buildOperatorFilter(userId: string): Filter<ITrain> {
  if (ObjectId.isValid(userId)) {
    return {
      $or: [{ operatorId: new ObjectId(userId) }, { operatorId: userId }],
    };
  }

  return { operatorId: userId };
}

function isOwnedByOperator(train: ITrain, operatorId: string): boolean {
  return Boolean(train.operatorId) && train.operatorId.toString() === operatorId;
}

function parseTrainObjectId(trainId: string): ObjectId {
  if (!ObjectId.isValid(trainId)) {
    throw new TrainServiceError(400, "VALIDATION_ERROR", "Invalid train ID.");
  }

  return new ObjectId(trainId);
}

async function findTrainOrThrow(
  trainId: string,
  operatorId: string
): Promise<ITrain> {
  const objectId = parseTrainObjectId(trainId);
  const existing = await trainCollection.findOne({ _id: objectId });

  if (!existing) {
    throw new TrainServiceError(404, "NOT_FOUND", "Train not found.");
  }

  if (!isOwnedByOperator(existing, operatorId)) {
    throw new TrainServiceError(
      403,
      "FORBIDDEN",
      "You do not have permission to access this train."
    );
  }

  return existing;
}

export async function createTrain(input: CreateTrainInput): Promise<TrainDTO> {
  const normalizedNumber = input.number.trim().toUpperCase();
  const trimmedName = input.name.trim();

  const existing = await trainCollection.findOne({ number: normalizedNumber });
  if (existing) {
    throw new TrainServiceError(
      409,
      "ALREADY_EXISTS",
      `Train with number '${normalizedNumber}' already exists.`
    );
  }

  const now = new Date();
  const doc: ITrain = {
    operatorId: toOperatorId(input.operatorId),
    number: normalizedNumber,
    name: trimmedName,
    seatCapacity: 100,
    status: input.status,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await trainCollection.insertOne(doc);
    return toTrainDTO({ ...doc, _id: result.insertedId });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new TrainServiceError(
        409,
        "ALREADY_EXISTS",
        `Train with number '${normalizedNumber}' already exists.`
      );
    }
    throw error;
  }
}

export type TrainSearchFilters = {
  from?: string;
  to?: string;
  date?: string;
  passengers?: number;
};

export async function listAllTrains(
  filters?: TrainSearchFilters
): Promise<TrainDTO[]> {
  const query: Filter<ITrain> = {};
  const hasSearchFilters = Boolean(
    filters?.from || filters?.to || filters?.date || filters?.passengers
  );

  if (hasSearchFilters) {
    query.status = "active";
  }

  if (filters?.passengers !== undefined) {
    query.seatCapacity = { $gte: filters.passengers };
  }

  const docs = await trainCollection
    .find(query)
    .sort({ createdAt: -1 })
    .toArray();
  return docs.map(toTrainDTO);
}

export async function listOperatorTrains(
  operatorId: string,
  status?: TrainStatus
): Promise<TrainDTO[]> {
  const filter: Filter<ITrain> = status
    ? { $and: [buildOperatorFilter(operatorId), { status }] }
    : buildOperatorFilter(operatorId);

  const docs = await trainCollection
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();

  return docs.map(toTrainDTO);
}

export async function getOperatorTrainById(
  trainId: string,
  operatorId: string
): Promise<TrainDTO> {
  const train = await findTrainOrThrow(trainId, operatorId);
  return toTrainDTO(train);
}

export async function updateOperatorTrain(
  trainId: string,
  operatorId: string,
  patch: UpdateTrainInput
): Promise<TrainDTO> {
  const existing = await findTrainOrThrow(trainId, operatorId);
  const updates: Partial<ITrain> = {
    updatedAt: new Date(),
  };

  if (patch.number !== undefined) {
    const normalizedNumber = patch.number.trim().toUpperCase();
    if (normalizedNumber !== existing.number) {
      const duplicate = await trainCollection.findOne({
        number: normalizedNumber,
        _id: { $ne: existing._id },
      });
      if (duplicate) {
        throw new TrainServiceError(
          409,
          "ALREADY_EXISTS",
          `Train with number '${normalizedNumber}' already exists.`
        );
      }
      updates.number = normalizedNumber;
    }
  }

  if (patch.name !== undefined) {
    updates.name = patch.name.trim();
  }

  if (patch.status !== undefined) {
    updates.status = patch.status;
  }

  try {
    const updated = await trainCollection.findOneAndUpdate(
      { _id: existing._id, ...buildOperatorFilter(operatorId) },
      { $set: updates },
      { returnDocument: "after" }
    );

    if (!updated) {
      throw new TrainServiceError(404, "NOT_FOUND", "Train not found.");
    }

    return toTrainDTO(updated);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new TrainServiceError(
        409,
        "ALREADY_EXISTS",
        `Train with number '${updates.number ?? existing.number}' already exists.`
      );
    }
    throw error;
  }
}

export async function deleteOperatorTrain(
  trainId: string,
  operatorId: string
): Promise<void> {
  const existing = await findTrainOrThrow(trainId, operatorId);

  const result = await trainCollection.deleteOne({
    _id: existing._id,
    ...buildOperatorFilter(operatorId),
  });

  if (result.deletedCount === 0) {
    throw new TrainServiceError(404, "NOT_FOUND", "Train not found.");
  }
}
