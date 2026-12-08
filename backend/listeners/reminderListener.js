const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    const formattedDate =
      date instanceof Date ? date.toISOString().split('T')[0] : String(date);
    console.log(
      `[REMINDER] start [${new Date().toISOString()}] Sending SMS for ${appointmentNo} (${doctorName}, ${formattedDate} at ${timeSlot})`
    );
    await delay(2000);
    console.log(
      `[REMINDER] done  [${new Date().toISOString()}] SMS reminder delivered for ${appointmentNo}`
    );
  } catch (err) {
    console.error(`[REMINDER] error [${new Date().toISOString()}] Failed for ${appointmentNo}:`, err.message);
  }
});
