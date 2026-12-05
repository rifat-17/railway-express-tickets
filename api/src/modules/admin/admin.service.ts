import { ObjectId, type Filter } from "mongodb";
import { db } from "../../config/db.ts";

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
