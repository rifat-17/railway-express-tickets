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

export class BookingServiceError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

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

/**
 * Loads one booking for its owner. Ownership is checked against the stored
 * `userId` rather than trusting any client-supplied identifier.
 */
export async function getBookingById(
  bookingId: string,
  userId: string
): Promise<BookingDTO> {
  if (!/^[a-f\d]{24}$/i.test(bookingId)) {
    throw new BookingServiceError(
      400,
      "VALIDATION_ERROR",
      "Invalid booking ID."
    );
  }

  const booking = await bookingCollection.findOne({
    _id: new ObjectId(bookingId),
  });

  if (!booking) {
    throw new BookingServiceError(404, "NOT_FOUND", "Booking not found.");
  }

  if (!booking.userId || booking.userId.toString() !== userId) {
    throw new BookingServiceError(
      403,
      "FORBIDDEN",
      "You do not have permission to access this booking."
    );
  }

  return toBookingDTO(booking);
}

/**
 * Loads every booking owned by the given authenticated user.
 */
export async function getBookingsByUser(
  userId: string
): Promise<BookingDTO[]> {
  const bookings = await bookingCollection
    .find({ userId: toUserId(userId) })
    .sort({ createdAt: -1 })
    .toArray();

  return bookings.map(toBookingDTO);
}

/**
 * Loads every booking made against one train. The train ID is validated here
 * so a malformed identifier never reaches the database query.
 */
export async function getBookingsByTrain(
  trainId: string
): Promise<BookingDTO[]> {
  if (!/^[a-f\d]{24}$/i.test(trainId)) {
    throw new BookingServiceError(400, "VALIDATION_ERROR", "Invalid train ID.");
  }

  const bookings = await bookingCollection
    .find({ trainId: new ObjectId(trainId) })
    .sort({ createdAt: -1 })
    .toArray();

  return bookings.map(toBookingDTO);
}
