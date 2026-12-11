import { Router } from "express";
import { requireAuth, requireRole } from "../identity/auth.middleware.ts";
import {
  createBooking,
  getBookingById,
  getMyBookings,
  getTrainBookings,
} from "./booking.controller.ts";
import { bookingCollection } from "./booking.model.ts";

export const bookingRouter = Router();

// Booking ownership always comes from the session. Any authenticated user may
// create a booking while the final role policy for booking is being decided.
bookingRouter.use(requireAuth);

bookingRouter.get("/", getMyBookings);
bookingRouter.get("/train/:trainId", requireRole("operator"), getTrainBookings);


bookingRouter.get('/agg', async (req, res) => {
  // const pipeline = [
  //   {
  //     $match: {
  //       status: 'CONFIRMED'
  //     }
  //   },

  //   {
  //     $sort : {
  //       createdAt: -1
  //     }
  //   },
  //   {
  //     $project : {
  //       _id: 0,
  //       status : 1,
  //       quantity : 1,
  //       createdAt: 1
  //     }
  //   },
  //   {
  //     $skip : 5
  //   },
  //   {
  //     $limit: 5
  //   },

  // ]

  // const pipeline = [
  //   {
  //     $group: {
  //       _id: '$status',
  //       totalBookings: {
  //         $sum: 1
  //       },
  //       totalPassengers: {
  //         $sum: '$quantity'
  //       },

  //     }
  //   }
  // ]


  const pipeline = [
    {
      $addFields: {
        userObjectId: {
          $toObjectId: '$userId'
        }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'userObjectId',
        foreignField: '_id',
        as: 'users'
      }
    },
    {
      $unwind: '$users'
    },
    {
      $addFields: {
        trainObjectId: {
          $toString: '$trainId'
        }
      }
    },
    {
      $lookup: {
        from: 'trains',
        localField: 'trainId',
        foreignField: '_id',
        as: 'train'
      }
    },
    {
      $unwind : 'train'
    },
    {
      $project: {
        _id: 1,
        userId: 1,
        userName: '$users.name',
        trainId: 1,
        trainObjectId: 1,
        trainNumber: 1,
        trainName: '$train.name',
        from: 1,
        to: 1,
        date: 1,
        coachClass: 1,
        contactEmail: 1,
        contactPhone: 1,
        specialRequests: 1,
        passengers: 1,
        status: 1,
        createdAt: 1,
        updatedAt: 1,

      }
    }
  ]

  const result = await bookingCollection.aggregate(pipeline).toArray();

})




bookingRouter.post("/", createBooking);
bookingRouter.get("/:id", getBookingById);
