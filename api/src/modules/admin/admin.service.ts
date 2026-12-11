import { ObjectId, type Filter } from "mongodb";
import { db } from "../../config/db.ts";
import { bookingCollection } from "../booking/booking.model.ts";
import paymentCollection from "../payment/payment.model.ts";

export type UserRole = "passenger" | "operator" | "admin";

export const VALID_ROLES: readonly UserRole[] = [
  "passenger",
  "operator",
  "admin",
];

export function isValidRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (VALID_ROLES as readonly string[]).includes(value)
  );
}

type UserDocument = {
  _id: ObjectId | string;
  name?: string;
  email: string;
  role?: string;
  emailVerified?: boolean;
  image?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export type AdminUserDTO = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  image: string | null;
  createdAt: string | null;
};

export type ListUsersParams = {
  search?: string;
  role?: UserRole;
  page: number;
  limit: number;
};

export type ListUsersResult = {
  users: AdminUserDTO[];
  meta: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toIsoString(value?: Date | string): string | null {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toAdminUserDTO(doc: UserDocument): AdminUserDTO {
  return {
    id: doc._id.toString(),
    name: doc.name ?? "Unnamed User",
    email: doc.email,
    role: isValidRole(doc.role) ? doc.role : "passenger",
    emailVerified: Boolean(doc.emailVerified),
    image: doc.image ?? null,
    createdAt: toIsoString(doc.createdAt),
  };
}

export async function listUsers(
  params: ListUsersParams
): Promise<ListUsersResult> {
  const collection = db.collection<UserDocument>("users");
  const filter: Filter<UserDocument> = {};

  if (params.role) {
    filter.role = params.role;
  }

  if (params.search && params.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const skip = (params.page - 1) * params.limit;

  const [docs, total] = await Promise.all([
    collection
      .find(filter, {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          emailVerified: 1,
          image: 1,
          createdAt: 1,
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    users: docs.map(toAdminUserDTO),
    meta: {
      page: params.page,
      limit: params.limit,
      total,
      hasMore: skip + docs.length < total,
    },
  };
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<AdminUserDTO | null> {
  const collection = db.collection<UserDocument>("users");

  const idFilter: Filter<UserDocument> = ObjectId.isValid(userId)
    ? { $or: [{ _id: new ObjectId(userId) }, { _id: userId }] }
    : { _id: userId };

  const updated = await collection.findOneAndUpdate(
    idFilter,
    {
      $set: {
        role,
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
      projection: {
        name: 1,
        email: 1,
        role: 1,
        emailVerified: 1,
        image: 1,
        createdAt: 1,
      },
    }
  );

  return updated ? toAdminUserDTO(updated) : null;
}

export type OverviewUsersByRole = {
  role: string;
  count: number;
};

export type OverviewTrainsByStatus = {
  status: string;
  count: number;
};

export type OverviewStatusBucket = {
  status: string;
  bookings: number;
  passengers: number;
};

export type OverviewCoachClassBucket = {
  coachClass: string;
  bookings: number;
  passengers: number;
};

export type OverviewRouteBucket = {
  from: string;
  to: string;
  bookings: number;
  passengers: number;
};

export type OverviewRecentBooking = {
  id: string;
  userName: string | null;
  trainNumber: string | null;
  trainName: string;
  from: string;
  to: string;
  date: string | null;
  coachClass: string;
  status: string;
  passengerCount: number;
  createdAt: string | null;
};

export type OverviewPaymentBucket = {
  status: string;
  attempts: number;
  amount: number;
};

export type AdminOverviewDTO = {
  totals: {
    users: number;
    trains: number;
    bookings: number;
    passengers: number;
    paidBookings: number;
    unpaidBookings: number;
  };
  revenue: {
    currency: string;
    collected: number;
    pending: number;
    failed: number;
    refunded: number;
  };
  usersByRole: OverviewUsersByRole[];
  trainsByStatus: OverviewTrainsByStatus[];
  bookingsByStatus: OverviewStatusBucket[];
  bookingsByCoachClass: OverviewCoachClassBucket[];
  topRoutes: OverviewRouteBucket[];
  paymentsByStatus: OverviewPaymentBucket[];
  recentBookings: OverviewRecentBooking[];
};

type UserRoleAggregation = {
  role: string;
  count: number;
};

type TrainStatusAggregation = {
  status: string;
  count: number;
};

type BookingFacets = {
  totals: Array<{
    bookings: number;
    passengers: number;
    paidBookings: number;
    unpaidBookings: number;
  }>;
  byStatus: OverviewStatusBucket[];
  byCoachClass: OverviewCoachClassBucket[];
  topRoutes: OverviewRouteBucket[];
  recentBookings: Array<
    Omit<OverviewRecentBooking, "createdAt"> & { createdAt: Date | string | null }
  >;
};

type PaymentAggregation = OverviewPaymentBucket;

const PASSENGER_COUNT_FIELD = {
  $size: { $ifNull: ["$passengers", []] },
};

/**
 * Loads the admin dashboard overview. Every section is a small `$group`
 * aggregation; the bookings sections share one `$facet` so they scan the
 * collection once.
 */
export async function getOverview(): Promise<AdminOverviewDTO> {
  const usersCollection = db.collection("users");
  const trainsCollection = db.collection("trains");

  const [bookingsFacets, paymentsByStatus, usersByRole, trainsByStatus] =
    await Promise.all([
      bookingCollection
        .aggregate<BookingFacets>([
          {
            $facet: {
              totals: [
                {
                  $group: {
                    _id: null,
                    bookings: { $sum: 1 },
                    passengers: { $sum: PASSENGER_COUNT_FIELD },
                    paidBookings: {
                      $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] },
                    },
                    unpaidBookings: {
                      $sum: { $cond: [{ $ne: ["$status", "paid"] }, 1, 0] },
                    },
                  },
                },
                { $project: { _id: 0 } },
              ],
              byStatus: [
                {
                  $group: {
                    _id: "$status",
                    bookings: { $sum: 1 },
                    passengers: { $sum: PASSENGER_COUNT_FIELD },
                  },
                },
                {
                  $project: {
                    _id: 0,
                    status: { $ifNull: ["$_id", "unknown"] },
                    bookings: 1,
                    passengers: 1,
                  },
                },
                { $sort: { bookings: -1 } },
              ],
              byCoachClass: [
                {
                  $group: {
                    _id: "$coachClass",
                    bookings: { $sum: 1 },
                    passengers: { $sum: PASSENGER_COUNT_FIELD },
                  },
                },
                {
                  $project: {
                    _id: 0,
                    coachClass: { $ifNull: ["$_id", "unknown"] },
                    bookings: 1,
                    passengers: 1,
                  },
                },
                { $sort: { bookings: -1 } },
              ],
              topRoutes: [
                {
                  $group: {
                    _id: { from: "$from", to: "$to" },
                    bookings: { $sum: 1 },
                    passengers: { $sum: PASSENGER_COUNT_FIELD },
                  },
                },
                { $sort: { bookings: -1, passengers: -1 } },
                { $limit: 5 },
                {
                  $project: {
                    _id: 0,
                    from: { $ifNull: ["$_id.from", ""] },
                    to: { $ifNull: ["$_id.to", ""] },
                    bookings: 1,
                    passengers: 1,
                  },
                },
              ],
              recentBookings: [
                { $sort: { createdAt: -1 } },
                { $limit: 5 },
                {
                  $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    as: "user",
                  },
                },
                {
                  $unwind: {
                    path: "$user",
                    preserveNullAndEmptyArrays: true,
                  },
                },
                {
                  $project: {
                    _id: 0,
                    id: { $toString: "$_id" },
                    userName: { $ifNull: ["$user.name", null] },
                    trainNumber: { $ifNull: ["$trainNumber", null] },
                    trainName: { $ifNull: ["$trainName", "Unknown train"] },
                    from: { $ifNull: ["$from", ""] },
                    to: { $ifNull: ["$to", ""] },
                    date: { $ifNull: ["$date", null] },
                    coachClass: { $ifNull: ["$coachClass", "SNIGDHA"] },
                    status: { $ifNull: ["$status", "unpaid"] },
                    passengerCount: PASSENGER_COUNT_FIELD,
                    createdAt: { $ifNull: ["$createdAt", null] },
                  },
                },
              ],
            },
          },
        ])
        .next(),
      paymentCollection
        .aggregate<PaymentAggregation>([
          {
            $group: {
              _id: "$status",
              attempts: { $sum: 1 },
              amount: { $sum: { $ifNull: ["$amount", 0] } },
            },
          },
          {
            $project: {
              _id: 0,
              status: { $ifNull: ["$_id", "unknown"] },
              attempts: 1,
              amount: 1,
            },
          },
          { $sort: { attempts: -1 } },
        ])
        .toArray(),
      usersCollection
        .aggregate<UserRoleAggregation>([
          { $group: { _id: "$role", count: { $sum: 1 } } },
          {
            $project: {
              _id: 0,
              role: { $ifNull: ["$_id", "passenger"] },
              count: 1,
            },
          },
          { $sort: { count: -1 } },
        ])
        .toArray(),
      trainsCollection
        .aggregate<TrainStatusAggregation>([
          { $group: { _id: "$status", count: { $sum: 1 } } },
          {
            $project: {
              _id: 0,
              status: { $ifNull: ["$_id", "unknown"] },
              count: 1,
            },
          },
          { $sort: { count: -1 } },
        ])
        .toArray(),
    ]);

  const totalsFacet = bookingsFacets?.totals[0];
  const recentBookings = (bookingsFacets?.recentBookings ?? []).map(
    (booking) => ({
      ...booking,
      createdAt: toIsoString(booking.createdAt ?? undefined),
    })
  );

  const amountFor = (statuses: readonly string[]): number =>
    paymentsByStatus
      .filter((bucket) => statuses.includes(bucket.status))
      .reduce((sum, bucket) => sum + bucket.amount, 0);

  const usersByRoleCounts: OverviewUsersByRole[] = usersByRole.map(
    (bucket) => ({
      role: bucket.role,
      count: bucket.count,
    })
  );
  const trainsByStatusCounts: OverviewTrainsByStatus[] = trainsByStatus.map(
    (bucket) => ({
      status: bucket.status,
      count: bucket.count,
    })
  );

  return {
    totals: {
      users: sumCounts(usersByRoleCounts),
      trains: sumCounts(trainsByStatusCounts),
      bookings: totalsFacet?.bookings ?? 0,
      passengers: totalsFacet?.passengers ?? 0,
      paidBookings: totalsFacet?.paidBookings ?? 0,
      unpaidBookings: totalsFacet?.unpaidBookings ?? 0,
    },
    // `payments.amount` is stored in whole BDT by the current payment flow.
    revenue: {
      currency: "BDT",
      collected: amountFor(["success"]),
      pending: amountFor(["pending", "processing"]),
      failed: amountFor(["failed", "cancelled"]),
      refunded: amountFor(["refunded"]),
    },
    usersByRole: usersByRoleCounts,
    trainsByStatus: trainsByStatusCounts,
    bookingsByStatus: bookingsFacets?.byStatus ?? [],
    bookingsByCoachClass: bookingsFacets?.byCoachClass ?? [],
    topRoutes: bookingsFacets?.topRoutes ?? [],
    paymentsByStatus,
    recentBookings,
  };
}

function sumCounts(buckets: Array<{ count: number }>): number {
  return buckets.reduce((sum, bucket) => sum + bucket.count, 0);
}
