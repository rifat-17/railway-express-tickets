

import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export type TrainStatus = "active" | "inactive";

export interface ITrain {
  _id?: string;
  number: string;
  name: string;
  seatCapacity: 100;
  status: TrainStatus;
  createdAt: string;
  updatedAt: string;
}


export const trainCollection = db.collection<ITrain>("trains"); 