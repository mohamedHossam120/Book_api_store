'use strict';

import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import bcrypt from 'bcrypt';

import logger from './middleware/logging.js';
import { Doctors } from './models/doctors.model.js';
import { Patients } from './models/patients.model.js';
import { Appointments } from './models/appointment.model.js';

import {
    validateAppointmentCredentails,
    validateLoginCredentails,
    validateRegisterCredentials
} from './service/validate.service.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;


const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5173'
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true); 
        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('CORS not allowed: ' + origin));
        }
    },
    credentials: true
}));


app.use(express.json());

app.post('/login', logger, async (req, res) => {
    const body = req.body;

    if (!validateLoginCredentails(body)) {
        return res.status(401).json({ error: "Wrong Credentials" });
    }

    let user = body.doctor
        ? await Doctors.findOne({ email: body.email })
        : await Patients.findOne({ email: body.email });

    if (!user) {
        return res.status(401).json({ error: "Wrong Credentials" });
    }

    const match = await bcrypt.compare(body.password, user.password);
    if (!match) {
        return res.status(401).json({ error: "Wrong Credentials" });
    }

    res.status(200).json({
        success: true,
        data: {
            id: user._id,
            name: user.name,
            doctor: user.doctor
        }
    });
});

app.post('/register', logger, async (req, res) => {
    const body = req.body;

    if (!validateRegisterCredentials(body)) {
        return res.status(401).json({ error: "Wrong Credentials" });
    }

    try {
        body.password = await bcrypt.hash(body.password, 10);

        const user = body.doctor
            ? await new Doctors(body).save()
            : await new Patients(body).save();

        res.status(200).json({
            success: true,
            data: {
                id: user._id,
                name: user.name,
                doctor: body.doctor
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ success: false, message: 'Registration failed.' });
    }
});

app.get('/doctors', logger, async (_req, res) => {
    const doctors = await Doctors.find();
    if (doctors.length === 0) {
        return res.status(404).json({ error: "No doctors found" });
    }
    res.status(200).json({ success: true, data: doctors });
});

app.get('/patient/:id', logger, async (req, res) => {
    const user = await Patients.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "Doctor not found" });
    res.status(200).json({ success: true, data: user });
});

app.get('/doctor/:id', logger, async (req, res) => {
    const user = await Doctors.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "Doctor not found" });
    res.status(200).json({ success: true, data: user });
});

app.get('/patients', logger, async (_req, res) => {
    const patients = await Patients.find();
    if (patients.length === 0)
        return res.status(404).json({ error: "No patients found" });

    res.status(200).json({ success: true, data: patients });
});

app.post('/appointment', logger, async (req, res) => {
    try {
        const appointments = await new Appointments(req.body).save();
        console.log(appointments)
        res.status(200).json({ success: true, data: appointments });
    } catch(err) {
        console.log(err)
        res.status(500).json({ success: false });
    }
});


app.get('/appointments', logger, async (_req, res) => {
    try {
        const appointments = await Appointments.find();
        res.status(200).json({ success: true, data: appointments });
    } catch {
        res.status(500).json({ success: false });
    }
});

mongoose.connect(process.env.MONGO_URL).then(() => {
    console.log("Connected to MongoDB");

    app.listen(port, () => {
        console.log("Server running on port", port);
    });
});
