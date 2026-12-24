import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const registerUser = async (req, res) => {

    try {

        const {
            firstName,
            lastName,
            email,
            phone,
            state,
            city,
            password
        } = req.body;

        if (
            !firstName?.trim() ||
            !lastName?.trim() ||
            !email?.trim() ||
            !phone ||
            !state?.trim() ||
            !city?.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const phoneRegex = /^[6-9]\d{9}$/;

        if (!phoneRegex.test(phone)) {
            return res.status(400).json({
                message: "Enter a valid 10-digit Indian mobile number"
            });
        }

        const passwordRegex = /^(?=.*[0-9])(?=.*[!@#$%^&*]).{6,}$/;

        if (!passwordRegex.test(password)) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters, one number and one special character"
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email.trim())) {
            return res.status(400).json({
                message: "Enter a valid email address"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {

            return res.status(400).json({
                message: "User already exists"
            });

        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({

            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            phone,
            state: state.trim(),
            city: city.trim(),
            password: hashedPassword

        });

        await user.save();

        res.status(201).json({

            message: "Registration Successful"

        });

    } catch (error) {

        res.status(500).json({

            message: error.message

        });

    }

};


export const loginUser = async (req, res) => {

    try {

        const { email, password } = req.body;

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {

            return res.status(400).json({

                message: "User not found"

            });

        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {

            return res.status(400).json({

                message: "Invalid Password"

            });

        }

        const token = jwt.sign(

            {
                id: user._id,
                role: user.role
            },

            process.env.JWT_SECRET,

            {
                expiresIn: process.env.JWT_EXPIRES
            }

        );

        res.status(200).json({

            message: "Login Successful",

            token,

            role: user.role,

            user: {

                id: user._id,

                firstName: user.firstName,

                email: user.email

            }

        });

    } catch (error) {

        res.status(500).json({

            message: error.message

        });

    }

};

export const getUsers = async (req, res) => {

    try {

        const users = await User.find().select("-password");

        res.status(200).json(users);

    }

    catch (error) {

        res.status(500).json({

            message: error.message

        });

    }

};