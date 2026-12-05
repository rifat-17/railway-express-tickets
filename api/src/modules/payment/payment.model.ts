
import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

// Payment status
export type PaymentStatus =
  | "pending"
  | "processing"
  | "success"
  | "failed"
  | "cancelled"
  | "refunded";

// Payment interface
export interface IPayment {
  _id?: ObjectId;

  bookingId: ObjectId;
  userId: ObjectId;

  transactionId: string;
  amount: number;
  currency: "BDT";

  gateway: "sslcommerz";
  status: PaymentStatus;

  paymentUrl?: string;
  gatewayResponse?: Record<string, unknown>;

  paidAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

// MongoDB collection
const paymentCollection = db.collection<IPayment>("payments");

// Indexes
// export const createPaymentIndexes = async () => {
//   await paymentCollection.createIndex(
//     { transactionId: 1 },
//     { unique: true }
//   );

//   await paymentCollection.createIndex({ bookingId: 1 });
//   await paymentCollection.createIndex({ userId: 1 });
//   await paymentCollection.createIndex({ status: 1 });
// };

export default paymentCollection;
