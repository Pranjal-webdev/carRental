import Car from "../models/Car.js";
import Booking from "../models/Booking.js";

export const getCars = async (req, res) => {

    try {

        const now = new Date();

        const bookings = await Booking.find({
            status: "Approved",
            returnDate: { $gt: now }
        });

        const bookedCarIds = new Set(
            bookings.flatMap(booking =>
                booking.cars.map(item => item.carId.toString())
            )
        );


        const cars = await Car.find();

        const updatedCars = cars.map(car => ({
            ...car.toObject(),
            isAvailable: car.available && !bookedCarIds.has(car._id.toString())
        }));

        res.status(200).json(updatedCars);

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};


export const getAvailableCars = async (req, res) => {
    try {
        const { pickupDate, returnDate } = req.query;

        if (!pickupDate || !returnDate) {
            return res.status(400).json({
                success: false,
                message: "Both dates are required"
            });
        }

        const pickup = new Date(pickupDate);
        const returning = new Date(returnDate);

        if (
            Number.isNaN(pickup.getTime()) ||
            Number.isNaN(returning.getTime()) ||
            returning <= pickup
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking dates"
            });
        }

        const bookings = await Booking.find({
            status: "Approved",
            pickupDate: { $lt: returning },
            returnDate: { $gt: pickup }
        });

        const bookedCarIds = new Set(
            bookings.flatMap(booking =>
                booking.cars.map(item =>
                    item.carId.toString()
                )
            )
        );

        const cars = await Car.find();

        const updatedCars = cars.map(car => ({
            ...car.toObject(),
            isAvailable:
                car.available && !bookedCarIds.has(car._id.toString())
        }));

        res.status(200).json({
            success: true,
            cars: updatedCars
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


export const getCarById = async (req, res) => {

    try {

        const car = await Car.findById(req.params.id);

        if (!car) {

            return res.status(404).json({

                message: "Car Not Found"

            });

        }

        res.json(car);

    }

    catch (error) {

        res.status(500).json({

            message: error.message

        });

    }
}


export const addCar = async (req, res) => {

    try {

        const car = new Car(req.body);

        await car.save();

        res.status(201).json({

            message: "Car Added Successfully",

            car

        });

    }

    catch (error) {

        res.status(500).json({

            message: error.message

        });

    }

};


export const deleteCar = async (req, res) => {

    try {

        const car = await Car.findByIdAndDelete(req.params.id);

        if (!car) {

            return res.status(404).json({

                message: "Car not found"

            });

        }

        res.status(200).json({

            message: "Car Deleted Successfully"

        });

    }

    catch (error) {

        res.status(500).json({

            message: error.message

        });

    }

};

export const updateCar = async (req, res) => {

    try {

        const car = await Car.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!car) {
            return res.status(404).json({
                message: "Car Not Found"
            });
        }

        res.status(200).json({
            message: "Car Updated Successfully",
            car
        });
    }

    catch (error) {

        console.log(error);

        res.status(500).json({
            message: error.message
        });

    }

};
