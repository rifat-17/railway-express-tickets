import type { Request, Response } from "express";
import type { AuthContext } from "../identity/auth.middleware.ts";
import {
  isValidCoachClass,
  isValidPassengerGender,
  isValidPassengerIdType,
  type CoachClass,
  type IBookingPassenger,
} from "./booking.model.ts";
import {
  BookingServiceError,
  createBooking as createBookingService,
  getBookingById as getBookingByIdService,
  getBookingsByTrain as getBookingsByTrainService,
  getBookingsByUser as getBookingsByUserService,
  type CreateBookingInput,
} from "./booking.service.ts";

const TRAIN_ID_PATTERN = /^[a-f\d]{24}$/i;
const TRAIN_NUMBER_PATTERN = /^[A-Z0-9]{1,20}$/;
const STATION_CODE_PATTERN = /^[A-Z]{2,10}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s()-]{8,20}$/;

const MAX_PASSENGERS = 100;
const MAX_NAME_LENGTH = 120;
const MAX_ID_NUMBER_LENGTH = 64;
const MAX_SPECIAL_REQUESTS_LENGTH = 500;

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

function getAuthContext(res: Response): AuthContext | null {
  const authContext = res.locals.auth as AuthContext | undefined;
  if (!authContext) {
    sendError(res, 401, "UNAUTHORIZED", "Authentication required.");
    return null;
  }
  return authContext;
}

function handleControllerError(res: Response, error: unknown): void {
  if (error instanceof BookingServiceError) {
    sendError(res, error.statusCode, error.code, error.message);
    return;
  }

  console.error("Booking controller error:", error);
  sendError(res, 500, "INTERNAL_ERROR", "Unable to process booking request.");
}

function getTodayInDhaka(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isRealDateOnly(value: string): boolean {
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function validateStationCode(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim().toUpperCase();
  return STATION_CODE_PATTERN.test(normalized) ? normalized : null;
}

function parsePassenger(
  value: unknown,
  index: number,
  details: ValidationDetail[]
): IBookingPassenger | null {
  const passenger = (value ?? {}) as Record<string, unknown>;
  const prefix = `passengers[${index}]`;

  const fullName =
    typeof passenger.fullName === "string" ? passenger.fullName.trim() : "";
  if (!fullName || fullName.length > MAX_NAME_LENGTH) {
    details.push({
      field: `${prefix}.fullName`,
      message: `Passenger name must be between 1 and ${MAX_NAME_LENGTH} characters.`,
    });
  }

  const rawAge = passenger.age;
  let age: number | null = null;
  if (
    typeof rawAge === "number" &&
    Number.isInteger(rawAge) &&
    rawAge >= 1 &&
    rawAge <= 120
  ) {
    age = rawAge;
  } else {
    details.push({
      field: `${prefix}.age`,
      message: "Passenger age must be an integer between 1 and 120.",
    });
  }

  const gender = isValidPassengerGender(passenger.gender)
    ? passenger.gender
    : null;
  if (!gender) {
    details.push({
      field: `${prefix}.gender`,
      message: "Passenger gender must be 'male', 'female', or 'other'.",
    });
  }

  const idType = isValidPassengerIdType(passenger.idType)
    ? passenger.idType
    : null;
  if (!idType) {
    details.push({
      field: `${prefix}.idType`,
      message:
        "Passenger ID type must be 'nid', 'passport', or 'birth_certificate'.",
    });
  }

  const idNumber =
    typeof passenger.idNumber === "string" ? passenger.idNumber.trim() : "";
  if (!idNumber || idNumber.length > MAX_ID_NUMBER_LENGTH) {
    details.push({
      field: `${prefix}.idNumber`,
      message: `Passenger ID number must be between 1 and ${MAX_ID_NUMBER_LENGTH} characters.`,
    });
  }

  if (!fullName || !age || !gender || !idType || !idNumber) {
    return null;
  }

  return { fullName, age, gender, idType, idNumber };
}

export async function createBooking(
  req: Request,
  res: Response
): Promise<void> {
  const authContext = getAuthContext(res);
  if (!authContext) {
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const details: ValidationDetail[] = [];

  const rawTrainId =
    typeof body.trainId === "string" ? body.trainId.trim() : "";
  const trainId =
    TRAIN_ID_PATTERN.test(rawTrainId) && rawTrainId.length > 0
      ? rawTrainId
      : null;
  if (!trainId) {
    details.push({
      field: "trainId",
      message: "Train ID must be a valid train identifier.",
    });
  }

  let trainNumber: string | undefined;
  if (
    body.trainNumber !== undefined &&
    body.trainNumber !== null &&
    body.trainNumber !== ""
  ) {
    const normalized =
      typeof body.trainNumber === "string"
        ? body.trainNumber.trim().toUpperCase()
        : "";

    if (!TRAIN_NUMBER_PATTERN.test(normalized)) {
      details.push({
        field: "trainNumber",
        message:
          "Train number must be 1 to 20 uppercase letters or numbers without spaces.",
      });
    } else {
      trainNumber = normalized;
    }
  }

  const trainName =
    typeof body.trainName === "string" ? body.trainName.trim() : "";
  if (!trainName || trainName.length > MAX_NAME_LENGTH) {
    details.push({
      field: "trainName",
      message: `Train name must be between 1 and ${MAX_NAME_LENGTH} characters.`,
    });
  }

  const from = validateStationCode(body.from);
  if (!from) {
    details.push({
      field: "from",
      message: "Origin station code must be 2 to 10 uppercase letters.",
    });
  }

  const to = validateStationCode(body.to);
  if (!to) {
    details.push({
      field: "to",
      message: "Destination station code must be 2 to 10 uppercase letters.",
    });
  }

  if (from && to && from === to) {
    details.push({
      field: "to",
      message: "Origin and destination stations cannot be identical.",
    });
  }

  let date: string | null = null;
  if (body.date !== undefined && body.date !== null && body.date !== "") {
    const rawDate = typeof body.date === "string" ? body.date.trim() : "";

    if (!DATE_PATTERN.test(rawDate) || !isRealDateOnly(rawDate)) {
      details.push({
        field: "date",
        message: "Journey date must be a valid YYYY-MM-DD date.",
      });
    } else if (rawDate < getTodayInDhaka()) {
      details.push({
        field: "date",
        message: "Journey date cannot be in the past.",
      });
    } else {
      date = rawDate;
    }
  }

  const coachClass: CoachClass | null = isValidCoachClass(body.coachClass)
    ? body.coachClass
    : null;
  if (!coachClass) {
    details.push({
      field: "coachClass",
      message: "Coach class must be a supported class.",
    });
  }

  const contactEmail =
    typeof body.contactEmail === "string"
      ? body.contactEmail.trim().toLowerCase()
      : "";
  if (
    !contactEmail ||
    contactEmail.length > 254 ||
    !EMAIL_PATTERN.test(contactEmail)
  ) {
    details.push({
      field: "contactEmail",
      message: "Contact email must be a valid email address.",
    });
  }

  const contactPhone =
    typeof body.contactPhone === "string" ? body.contactPhone.trim() : "";
  if (!contactPhone || !PHONE_PATTERN.test(contactPhone)) {
    details.push({
      field: "contactPhone",
      message: "Contact phone must be between 8 and 20 valid characters.",
    });
  }

  let specialRequests = "";
  if (
    body.specialRequests !== undefined &&
    body.specialRequests !== null
  ) {
    if (typeof body.specialRequests !== "string") {
      details.push({
        field: "specialRequests",
        message: "Special requests must be text.",
      });
    } else if (body.specialRequests.trim().length > MAX_SPECIAL_REQUESTS_LENGTH) {
      details.push({
        field: "specialRequests",
        message: `Special requests must be ${MAX_SPECIAL_REQUESTS_LENGTH} characters or fewer.`,
      });
    } else {
      specialRequests = body.specialRequests.trim();
    }
  }

  const passengers: IBookingPassenger[] = [];
  if (
    !Array.isArray(body.passengers) ||
    body.passengers.length < 1 ||
    body.passengers.length > MAX_PASSENGERS
  ) {
    details.push({
      field: "passengers",
      message: `Provide between 1 and ${MAX_PASSENGERS} passengers.`,
    });
  } else {
    body.passengers.forEach((value, index) => {
      const passenger = parsePassenger(value, index, details);
      if (passenger) {
        passengers.push(passenger);
      }
    });
  }

  if (
    details.length > 0 ||
    !trainId ||
    !trainName ||
    !from ||
    !to ||
    !coachClass ||
    !contactEmail ||
    !contactPhone ||
    passengers.length === 0
  ) {
    sendError(res, 400, "VALIDATION_ERROR", "Invalid booking input.", details);
    return;
  }

  const input: CreateBookingInput = {
    userId: authContext.userId,
    trainId,
    trainNumber,
    trainName,
    from,
    to,
    date,
    coachClass,
    contactEmail,
    contactPhone,
    specialRequests,
    passengers,
  };

  try {
    const booking = await createBookingService(input);

    res.status(201).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}

export async function getBookingById(
  req: Request,
  res: Response
): Promise<void> {
  const authContext = getAuthContext(res);
  if (!authContext) {
    return;
  }

  const bookingId = req.params.id;
  if (!bookingId || typeof bookingId !== "string") {
    sendError(res, 400, "VALIDATION_ERROR", "Booking ID is required.");
    return;
  }

  try {
    const booking = await getBookingByIdService(
      bookingId,
      authContext.userId
    );

    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}

export async function getMyBookings(
  _req: Request,
  res: Response
): Promise<void> {
  const authContext = getAuthContext(res);
  if (!authContext) {
    return;
  }

  try {
    const bookings = await getBookingsByUserService(authContext.userId);

    res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}

export async function getTrainBookings(
  req: Request,
  res: Response
): Promise<void> {
  const trainId = req.params.trainId;
  if (!trainId || typeof trainId !== "string") {
    sendError(res, 400, "VALIDATION_ERROR", "Train ID is required.");
    return;
  }

  try {
    const bookings = await getBookingsByTrainService(trainId);

    res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    handleControllerError(res, error);
  }
}
