const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const appointmentEvents = require('../events/appointmentEvents');

const STATUS_ORDER = ['booked', 'checked-in', 'in-consultation', 'completed'];

const generateAppointmentNo = () => {
  const timestampPart = Date.now().toString().slice(-6);
  const randomPart = Math.floor(100 + Math.random() * 900);
  return `MS${timestampPart}${randomPart}`;
};

const computePayableFee = (consultationFee, visitType) => {
  return visitType === 'video'
    ? Math.round(consultationFee * 0.8)
    : consultationFee;
};

/**
 * POST /api/v1/appointments
 * Books a non-clashing slot for an available doctor and emits async reminder event.
 */
const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
    const date = req.normalizedDate;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is currently unavailable.',
      });
    }

    const existing = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor.',
      });
    }

    const fee = computePayableFee(doctor.consultationFee, visitType);
    const appointmentNo = generateAppointmentNo();

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/appointments/my
 * Lists the logged-in patient's appointments sorted newest first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/appointments
 * Lists clinic appointments for doctors/admins.
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Owner-only cancellation allowed only while status is 'booked'.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointment.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor-only forward-only transition: booked -> checked-in -> in-consultation -> completed.
 */
const advanceAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const currentIndex = STATUS_ORDER.indexOf(appointment.status);
    if (currentIndex === -1 || currentIndex === STATUS_ORDER.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance appointment status from '${appointment.status}'.`,
      });
    }

    const nextStatus = STATUS_ORDER[currentIndex + 1];

    if (req.body && req.body.status !== undefined && req.body.status !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${req.body.status}'. Next allowed status is '${nextStatus}'.`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  advanceAppointmentStatus,
};
