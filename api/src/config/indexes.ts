import { bookingCollection } from "../modules/booking/booking.model.ts";
import paymentCollection from "../modules/payment/payment.model.ts";

/**
 * Creates the indexes the admin overview aggregations rely on.
 * `users.role` is already indexed by Better Auth.
 */
export async function ensureIndexes(): Promise<void> {
  await Promise.all([
    paymentCollection.createIndex({ status: 1 }),
    bookingCollection.createIndex({ status: 1 }),
    bookingCollection.createIndex({ createdAt: -1 }),
  ]);

  console.log("Database indexes are ready.");
}
