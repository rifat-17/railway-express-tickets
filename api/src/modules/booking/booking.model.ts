import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export type BookingStatus = "unpaid" | "paid";

export type CoachClass = "SNIGDHA" | "AC_B" | "AC_S" | "S_CHAIR" | "SHOVAN";

export const VALID_COACH_CLASSES: readonly CoachClass[] = [
  "SNIGDHA",
  "AC_B",
  "AC_S",
  "S_CHAIR",
  "SHOVAN",
];

export function isValidCoachClass(value: unknown): value is CoachClass {
  return (
    typeof value === "string" &&
    (VALID_COACH_CLASSES as readonly string[]).includes(value)
  );
}

export type PassengerGender = "male" | "female" | "other";

export const VALID_PASSENGER_GENDERS: readonly PassengerGender[] = [
  "male",
  "female",
  "other",
];

export function isValidPassengerGender(
  value: unknown
): value is PassengerGender {
  return (
    typeof value === "string" &&
    (VALID_PASSENGER_GENDERS as readonly string[]).includes(value)
  );
}

export type PassengerIdType = "nid" | "passport" | "birth_certificate";

export const VALID_PASSENGER_ID_TYPES: readonly PassengerIdType[] = [
  "nid",
  "passport",
  "birth_certificate",
];

export function isValidPassengerIdType(
  value: unknown
): value is PassengerIdType {
  return (
    typeof value === "string" &&
    (VALID_PASSENGER_ID_TYPES as readonly string[]).includes(value)
  );
}

export interface IBookingPassenger {
  fullName: string;
  age: number;
  gender: PassengerGender;
  idType: PassengerIdType;
  idNumber: string;
}

export interface IBooking {
  _id?: ObjectId;
  userId: ObjectId | string;
  trainId: ObjectId;
  trainNumber: string | null;
  trainName: string;
  from: string;
  to: string;
  date: string | null;
  coachClass: CoachClass;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string;
  passengers: IBookingPassenger[];
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingPassengerDTO = {
  fullName: string;
  age: number;
  gender: PassengerGender;
  idType: PassengerIdType;
  idNumber: string;
};

export type BookingDTO = {
  bookingId: string;
  userId: string;
  trainId: string;
  trainNumber: string | null;
  trainName: string;
  from: string;
  to: string;
  date: string | null;
  coachClass: CoachClass;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string;
  passengers: BookingPassengerDTO[];
  status: BookingStatus;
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

export function toBookingDTO(doc: IBooking): BookingDTO {
  return {
    bookingId: doc._id ? doc._id.toString() : "",
    userId: doc.userId ? doc.userId.toString() : "",
    trainId: doc.trainId.toString(),
    trainNumber: doc.trainNumber ?? null,
    trainName: doc.trainName,
    from: doc.from,
    to: doc.to,
    date: doc.date ?? null,
    coachClass: isValidCoachClass(doc.coachClass) ? doc.coachClass : "SNIGDHA",
    contactEmail: doc.contactEmail,
    contactPhone: doc.contactPhone,
    specialRequests: doc.specialRequests ?? "",
    passengers: doc.passengers.map((passenger) => ({
      fullName: passenger.fullName,
      age: passenger.age,
      gender: passenger.gender,
      idType: passenger.idType,
      idNumber: passenger.idNumber,
    })),
    status: doc.status === "paid" ? "paid" : "unpaid",
    createdAt: toIsoOrNow(doc.createdAt),
    updatedAt: toIsoOrNow(doc.updatedAt),
  };
}

export const bookingCollection = db.collection<IBooking>("bookings");
