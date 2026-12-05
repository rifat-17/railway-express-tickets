import "dotenv/config";

import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";

import { client, db } from "../../config/db.ts";

const clientUrl = process.env.CLIENT_URL ?? "http://localhost:3000";
const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:5001";
const secret = process.env.BETTER_AUTH_SECRET;
const isProduction = process.env.NODE_ENV === "production";

if (!secret) {
  throw new Error(
    "BETTER_AUTH_SECRET is required. Add it to api/.env before starting the API."
  );
}

if (
  isProduction &&
  (secret.startsWith("replace-") ||
    clientUrl.includes("localhost") ||
    baseURL.includes("localhost"))
) {
  throw new Error(
    "Production auth configuration is incomplete. Set BETTER_AUTH_SECRET, BETTER_AUTH_URL, and CLIENT_URL."
  );
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function assertSignUpInput(body: unknown): void {
  if (!body || typeof body !== "object") {
    return;
  }

  const { name, email, password } = body as {
    email?: unknown;
    name?: unknown;
    password?: unknown;
  };

  if (typeof name !== "string" || name.trim().length === 0) {
    throw new APIError("BAD_REQUEST", {
      code: "VALIDATION_ERROR",
      message: "Enter your full name.",
    });
  }

  if (name.trim().length > 120) {
    throw new APIError("BAD_REQUEST", {
      code: "VALIDATION_ERROR",
      message: "Name must be 120 characters or fewer.",
    });
  }

  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !emailPattern.test(email.trim())
  ) {
    throw new APIError("BAD_REQUEST", {
      code: "VALIDATION_ERROR",
      message: "Enter a valid email address.",
    });
  }

  if (typeof password !== "string" || password.length < 8) {
    throw new APIError("BAD_REQUEST", {
      code: "VALIDATION_ERROR",
      message: "Password must be at least 8 characters long.",
    });
  }

  if (password.length > 128) {
    throw new APIError("BAD_REQUEST", {
      code: "VALIDATION_ERROR",
      message: "Password must be 128 characters or fewer.",
    });
  }

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    throw new APIError("BAD_REQUEST", {
      code: "VALIDATION_ERROR",
      message: "Password must include both uppercase and lowercase letters.",
    });
  }

  if (!/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new APIError("BAD_REQUEST", {
      code: "VALIDATION_ERROR",
      message: "Password must include at least one number and one symbol.",
    });
  }
}

export const auth = betterAuth({
  appName: "Railway Express",
  baseURL,
  secret,
  trustedOrigins: [clientUrl],
  database: mongodbAdapter(db, {
    client,
    // The database design uses plural collection names (users, sessions, ...).
    usePlural: true,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // FR-6: enable once the transactional email provider is configured.
    requireEmailVerification: false,
  },
  session: {
    // U-ARCH-06: 30-day absolute session, refreshed daily.
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "passenger",
        // Roles are server-managed; clients must never be able to set this.
        input: false,
        index: true,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        assertSignUpInput(ctx.body);
      }
    }),
  },
});
