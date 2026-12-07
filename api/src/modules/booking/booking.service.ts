import { ObjectId } from "mongodb";
import {
  bookingCollection,
  toBookingDTO,
  type BookingDTO,
  type BookingStatus,
  type CoachClass,
  type IBooking,
  type IBookingPassenger,
} from "./booking.model.ts";

export type CreateBookingInput = {
  userId: string;
  trainId: string;
  trainNumber?: string;
  trainName: string;
  from: string;
  to: string;
  date?: string | null;
  coachClass: CoachClass;
  contactEmail: string;
  contactPhone: string;
  specialRequests?: string;
  passengers: IBookingPassenger[];
};

function toUserId(userId: string): ObjectId | string {
  return ObjectId.isValid(userId) ? new ObjectId(userId) : userId;
}

/**
 * Saves a new booking in the `unpaid` state. Ownership always comes from the
 * authenticated session, never from the request body.
 */
export async function createBooking(
  input: CreateBookingInput
): Promise<BookingDTO> {
  const now = new Date();
  const status: BookingStatus = "unpaid";
  const doc: IBooking = {
    userId: toUserId(input.userId),
    trainId: new ObjectId(input.trainId),
    trainNumber: input.trainNumber ?? null,
    trainName: input.trainName,
    from: input.from,
    to: input.to,
    date: input.date ?? null,
    coachClass: input.coachClass,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone,
    specialRequests: input.specialRequests ?? "",
    passengers: input.passengers.map((passenger) => ({
      fullName: passenger.fullName,
      age: passenger.age,
      gender: passenger.gender,
      idType: passenger.idType,
      idNumber: passenger.idNumber,
    })),
    status,
    createdAt: now,
    updatedAt: now,
  };

  const result = await bookingCollection.insertOne(doc);

  return toBookingDTO({ ...doc, _id: result.insertedId });
}
