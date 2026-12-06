import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export type TrainStatus = "active" | "inactive";

export const VALID_TRAIN_STATUSES: readonly TrainStatus[] = [
  "active",
  "inactive",
];

export function isValidTrainStatus(value: unknown): value is TrainStatus {
  return (
    typeof value === "string" &&
    (VALID_TRAIN_STATUSES as readonly string[]).includes(value)
  );
}

export interface ITrain {
  _id?: ObjectId;
  operatorId: ObjectId | string;
  number: string;
  name: string;
  seatCapacity: number;
  status: TrainStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type TrainDTO = {
  id: string;
  operatorId: string;
  number: string;
  name: string;
  seatCapacity: 100;
  status: TrainStatus;
  createdAt: string;
  updatedAt: string;
};

function toIsoOrNow(value?: Date | string): string {
  if (!value) {
    return new Date().toISOString();
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? new Date().toISOString()
    : date.toISOString();
}

export function toTrainDTO(doc: ITrain): TrainDTO {
  return {
    id: doc._id ? doc._id.toString() : "",
    operatorId: doc.operatorId ? doc.operatorId.toString() : "",
    number: doc.number,
    name: doc.name,
    seatCapacity: 100,
    status: isValidTrainStatus(doc.status) ? doc.status : "active",
    createdAt: toIsoOrNow(doc.createdAt),
    updatedAt: toIsoOrNow(doc.updatedAt),
  };
}

export const trainCollection = db.collection<ITrain>("trains");
