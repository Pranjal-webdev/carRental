import Booking from "../models/Booking.js";
import Cart from "../models/Cart.js";

export const placeOrder = async (req, res) => {

    try {

        const {

            fullName,
            email,
            phone,
            address,
            city,
            state,
            pincode,
            paymentMethod,
            totalPrice,
            pickupDate,
            returnDate,
            pickupLocation

        } = req.body;

        const cart = await Cart.find({
            user: req.user.id
        });

        if (cart.length === 0) {

            return res.status(400).json({

                message: "Cart is Empty"

            });

        }


        const pickup = new Date(pickupDate);
        const returning = new Date(returnDate);

        if (
            !pickupDate ||
            !returnDate ||
            Number.isNaN(pickup.getTime()) ||
            Number.isNaN(returning.getTime()) ||
            returning <= pickup
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select valid pickup and return dates."
            });
        }

        const carIds = cart.map(item => item.carId);

        const conflictingBooking = await Booking.findOne({
            status: "Approved",
            pickupDate: { $lt: returning },
            returnDate: { $gt: pickup },
            cars: {
                $elemMatch: {
                    carId: { $in: carIds }
                }
            }
        });

        if (conflictingBooking) {
            return res.status(409).json({
                success: false,
                message: "One or more cars are unavailable for selected dates."
            });
        }


        const booking = new Booking({

            user: req.user.id,

            cars: cart.map((item) => ({

                carId: item.carId,

                quantity: item.quantity

            })),

            fullName,
            email,
            phone,
            address,
            city,
            state,
            pincode,
            paymentMethod,
            totalPrice,
            pickupDate,
            returnDate,
            pickupLocation

        });

        await booking.save();

        await Cart.deleteMany({
            user: req.user.id
        });

        res.status(201).json({

            success: true,
            message: "Order Placed Successfully",
            booking

        });

    } catch (error) {

        res.status(500).json({

            message: error.message

        });

    }

};



export const getAllBookings = async (req, res) => {

    try {

        const bookings = await Booking.find()

            .populate("cars.carId")

            .sort({
                createdAt: -1
            });

        res.status(200).json({
            success: true,
            bookings
        });
    }

    catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

export const updateBookingStatus = async (req, res) => {

    try {

        const booking = await Booking.findById(req.params.id);

        if (!booking) {

            return res.status(404).json({

                success: false,
                message: "Booking Not Found"
            });
        }

        const newStatus = req.body.status;

        const allowedStatuses = [
            "Pending",
            "Approved",
            "Rejected",
            "Completed"
        ];

        if (!allowedStatuses.includes(newStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status"
            });
        }

        if (newStatus === "Approved") {

            const carIds = booking.cars.map(item => item.carId);

            const existingBooking = await Booking.findOne({
                _id: { $ne: booking._id },
                status: "Approved",

                pickupDate: { $lt: booking.returnDate },
                returnDate: { $gt: booking.pickupDate },

                cars: {
                    $elemMatch: {
                        carId: { $in: carIds }
                    }
                }
            });

            if (existingBooking) {
                return res.status(409).json({
                    success: false,
                    message: "Car is unavailable for selected dates."
                });
            }
        }


        booking.status = newStatus;

        await booking.save();

        res.status(200).json({
            success: true,
            message: "Booking status Updated",
            booking
        });
    }

    catch (error) {

        res.status(500).json({

            success: false,
            message: error.message

        });

    }

};


export const deleteBooking = async (req, res) => {

    try {

        const booking = await Booking.findById(req.params.id);

        if (!booking) {

            return res.status(404).json({
                success: false,
                message: "Booking Not Found"
            });
        }

        await booking.deleteOne();

        res.status(200).json({
            success: true,
            message: "Booking Deleted Successfully"
        })
    }

    catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getMyBookings = async (req, res) => {

    try {

        const bookings = await Booking.find({
            user: req.user.id
        })
            .populate("cars.carId")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            bookings
        });

    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

export const cancelBooking = async (req, res) => {

    try {

        const booking = await Booking.findById(req.params.id);

        if (!booking) {

            return res.status(404).json({
                success: false,
                message: "Booking Not Found"
            });

        }
        if (!booking) {

            return res.status(400).json({
                success: false,
                message: "Booking Not Found"
            })
        }

        if (booking.user.toString() !== req.user.id) {

            return res.status(403).json({
                success: false,
                message: "You can cancel only your own booking"
            });

        }

        if (booking.status !== "Pending") {

            return res.status(400).json({
                success: false,
                message: "Only Pending Bookings can be cancelled"
            });

        }


        booking.status = "Cancelled";
        await booking.save();

        res.status(200).json({
            success: true,
            message: "Booking Cancelled Successfully"
        });
    }
    catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

};
