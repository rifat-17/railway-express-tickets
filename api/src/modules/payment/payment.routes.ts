import { Router } from "express";
import { ObjectId } from "mongodb";
import paymentController from "./payment.controller.ts";
import { bookingCollection } from "../booking/booking.model.ts";
import SSLCommerzPayment from "sslcommerz-lts";
import 'dotenv/config'

export const paymentRouter = Router();

// No trip/fare collection exists yet, so the existing 100 BDT init amount is
// treated as the per-seat fare until server-side trip fares are introduced.
const PER_SEAT_FARE_BDT = 100;

paymentRouter.get('/', paymentController.getAllPayments);

const getSSLCz = () => {
    const sslcz = new SSLCommerzPayment(process.env.SSLCOMMERZ_STORE_ID,
        process.env.SSLCOMMERZ_STORE_PASSWORD,
        process.env.SSLCOMMERZ_STORE_IS_LIVE === 'true')

    return sslcz;   
}

paymentRouter.post('/init', async (req, res) => {
    const { bookingId } = (req.body ?? {}) as { bookingId?: string };

    if (typeof bookingId !== 'string' || !/^[a-f\d]{24}$/i.test(bookingId)) {
        res.status(400).json({ success: false, message: 'A valid booking ID is required.' });
        return;
    }

    const booking = await bookingCollection.findOne({ _id: new ObjectId(bookingId) });

    if (!booking) {
        res.status(404).json({ success: false, message: 'Booking not found.' });
        return;
    }

    const totalAmount = booking.passengers.length * PER_SEAT_FARE_BDT;
    const tranId = new ObjectId().toHexString();

    console.log('Payment init data:', {
        bookingId,
        trainName: booking.trainName,
        coachClass: booking.coachClass,
        passengers: booking.passengers.length,
        totalAmount,
        tranId,
    });

    const data = {
        total_amount: totalAmount,
        currency: 'BDT',
        tran_id: tranId, // unique for every payment attempt
        value_a: bookingId, // returned by SSLCommerz on validation
        success_url: `${req.protocol}://${req.get('host')}/api/v1/payments/success`,
        fail_url: `${process.env.CLIENT_URL}/api/v1/payment/failure`,
        cancel_url: `${process.env.CLIENT_URL}/api/v1/payment/cancel`,
        ipn_url: `${process.env.CLIENT_URL}/api/v1/payment/ipn`,
        shipping_method: 'Courier',
        product_name: 'Computer.',
        product_category: 'Electronic',
        product_profile: 'general',
        cus_name: 'Customer Name',
        cus_email: 'customer@example.com',
        cus_add1: 'Dhaka',
        cus_add2: 'Dhaka',
        cus_city: 'Dhaka',
        cus_state: 'Dhaka',
        cus_postcode: '1000',
        cus_country: 'Bangladesh',
        cus_phone: '01711111111',
        cus_fax: '01711111111',
        ship_name: 'Customer Name',
        ship_add1: 'Dhaka',
        ship_add2: 'Dhaka',
        ship_city: 'Dhaka',
        ship_state: 'Dhaka',
        ship_postcode: 1000,
        ship_country: 'Bangladesh',
    };



    try {
        const apiResponse = await getSSLCz().init(data);
        const gatewayPageUrl = apiResponse.GatewayPageURL;

        if (!gatewayPageUrl) {
            res.status(502).json({ success: false, message: 'Unable to start payment.' });
            return;
        }

        res.json({ success: true, url: gatewayPageUrl });
    } catch (error) {
        console.error('Payment init error:', error);
        res.status(502).json({ success: false, message: 'Unable to start payment.' });
    }
})

//'http://localhost:3000/payment/success'

paymentRouter.post('/success', async (req, res) => {
    const clientUrl = process.env.CLIENT_URL;
    const { val_id, value_a } = req.body;

    try {
        const validationRes = await getSSLCz().validate({ val_id });

        if (validationRes.status !== 'VALID' && validationRes.status !== 'VALIDATED') {
            res.redirect(`${clientUrl}/payment/failure`);
            return;
        }

        // value_a is the bookingId sent during init; prefer the value returned
        // by the validation API over the browser redirect payload.
        const bookingId = validationRes.value_a || value_a;

        if (typeof bookingId !== 'string' || !/^[a-f\d]{24}$/i.test(bookingId)) {
            res.redirect(`${clientUrl}/payment/failure`);
            return;
        }

        const result = await bookingCollection.updateOne(
            { _id: new ObjectId(bookingId) },
            { $set: { status: 'paid', updatedAt: new Date() } }
        );

        res.redirect(
            `${clientUrl}/payment/${result.matchedCount > 0 ? 'success' : 'failure'}`
        );
    } catch (error) {
        console.error('Payment success error:', error);
        res.redirect(`${clientUrl}/payment/failure`);
    }
})

