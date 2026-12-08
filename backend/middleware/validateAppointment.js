const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS } = require('../models/Appointment');

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

/**
 * Normalizes a YYYY-MM-DD or ISO date string into UTC midnight Date,
 * returning null if invalid.
 */
const normalizeToUtcMidnight = (input) => {
  if (!input || typeof input !== 'string') return null;
  const datePart = input.includes('T') ? input.split('T')[0] : input.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const fallback = new Date(input);
    if (Number.isNaN(fallback.getTime())) return null;
    return new Date(
      Date.UTC(fallback.getUTCFullYear(), fallback.getUTCMonth(), fallback.getUTCDate())
    );
  }
  const [year, month, day] = datePart.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
};

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId is required.',
    });
  }

  const normalizedDate = normalizeToUtcMidnight(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'A valid appointment date is required.',
    });
  }

  const todayLocalStr = new Date().toLocaleDateString('en-CA');
  const todayUtcMidnight = normalizeToUtcMidnight(todayLocalStr);
  if (normalizedDate < todayUtcMidnight) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  if (visitType !== undefined && !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: 'visitType must be either in-person or video.',
    });
  }

  req.normalizedDate = normalizedDate;
  next();
};

module.exports = validateAppointment;
