import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayStr = () => new Date().toLocaleDateString('en-CA');

function getDoctorList(response) {
  if (Array.isArray(response)) return response;
  return response?.doctors || response?.data || [];
}

export default function BookAppointmentPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [specialty, setSpecialty] = useState('All Specialties');
  const [search, setSearch] = useState('');
  const [today] = useState(getTodayStr);
  const [date, setDate] = useState(getTodayStr);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [confirmedApptNo, setConfirmedApptNo] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      try {
        setLoading(true);
        const response = await api.getDoctors();
        if (active) {
          const list = getDoctorList(response);
          setDoctors(list);
          const firstAvail = list.find((d) => d.isAvailable) || list[0];
          if (firstAvail) setDoctorId(firstAvail._id);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  const specialties = useMemo(
    () => ['All Specialties', ...new Set(doctors.map((d) => d.specialization))],
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) => {
      const matchesSpecialty =
        specialty === 'All Specialties' || doctor.specialization === specialty;
      const matchesSearch = `${doctor.name} ${doctor.specialization}`
        .toLowerCase()
        .includes(search.toLowerCase());
      return matchesSpecialty && matchesSearch;
    });
  }, [doctors, specialty, search]);

  // Derived during render from selected doctor and visitType (not stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleBooking = async (event) => {
    event.preventDefault();
    if (!doctorId || !date || !timeSlot) {
      setError('Please select a doctor, date, and time slot.');
      return;
    }

    try {
      setBooking(true);
      setError('');
      setConfirmedApptNo('');

      const res = await api.createAppointment({
        doctorId,
        date,
        timeSlot,
        visitType,
      });

      setConfirmedApptNo(res.appointment?.appointmentNo || 'Confirmed');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message);
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="booking-page">
      <section className="booking-hero">
        <div>
          <span className="booking-eyebrow">MEDISLOT HEALTHCARE</span>
          <h1>
            Find the right doctor.
            <br />
            Book with confidence.
          </h1>
          <p>
            Select a specialist, choose an in-person clinic visit or a video
            consultation (20% off), and lock your morning OPD slot instantly.
          </p>
        </div>

        <div className="hero-decoration">
          <span>+</span>
          <strong>
            Care that
            <br />
            comes first.
          </strong>
        </div>
      </section>

      <section className="booking-search">
        <input
          type="search"
          placeholder="Search doctor or specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          aria-label="Filter by specialization"
        >
          {specialties.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </section>

      <section className="booking-content">
        <div className="doctor-section">
          <div className="section-heading">
            <div>
              <span className="section-kicker">OUR SPECIALISTS</span>
              <h2>Meet our doctors</h2>
              <p>Choose a healthcare professional for your consultation.</p>
            </div>
            <span className="doctor-count">{filteredDoctors.length} doctors</span>
          </div>

          {loading ? (
            <div className="loading-state">Loading specialists...</div>
          ) : filteredDoctors.length === 0 ? (
            <div className="empty-state">
              <h3>No doctors found</h3>
              <p>Try another search or specialty.</p>
            </div>
          ) : (
            <div className="professional-doctor-grid">
              {filteredDoctors.map((doctor) => {
                const isSelected = doctorId === doctor._id;
                return (
                  <article
                    className={`professional-doctor-card ${
                      isSelected ? 'selected' : ''
                    }`}
                    key={doctor._id}
                  >
                    <div className="doctor-card-top">
                      <div className="doctor-avatar">
                        {doctor.name?.replace(/^Dr\.\s*/i, '').charAt(0) || 'D'}
                      </div>
                      <span
                        className={
                          doctor.isAvailable
                            ? 'availability available'
                            : 'availability unavailable'
                        }
                      >
                        {doctor.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>

                    <h3>{doctor.name}</h3>
                    <p className="doctor-specialty">{doctor.specialization}</p>

                    <div className="doctor-fee">
                      <span>In-person · Video (80%)</span>
                      <strong>
                        ₹{doctor.consultationFee} · ₹
                        {Math.round(doctor.consultationFee * 0.8)}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className={
                        isSelected
                          ? 'doctor-select-btn chosen'
                          : 'doctor-select-btn'
                      }
                      onClick={() => {
                        setDoctorId(doctor._id);
                        setError('');
                      }}
                    >
                      {isSelected ? 'Selected' : 'Select Doctor'}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <aside className="booking-form-panel">
          <div className="booking-form-heading">
            <span className="section-kicker">SCHEDULE YOUR VISIT</span>
            <h2>Appointment details</h2>
            <p>Complete the details below to lock your appointment slot.</p>
          </div>

          <form onSubmit={handleBooking}>
            <div className="form-group">
              <label htmlFor="doctor-select">Selected Doctor</label>
              <select
                id="doctor-select"
                value={doctorId}
                onChange={(e) => {
                  setDoctorId(e.target.value);
                  setError('');
                }}
                required
              >
                <option value="">-- Choose a specialist --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} ({doc.specialization}) — ₹{doc.consultationFee}
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="appointment-date">Appointment date</label>
              <input
                id="appointment-date"
                type="date"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="time-slot-select">Available time slots</label>
              <select
                id="time-slot-select"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                style={{ marginBottom: '10px' }}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              <div className="time-slot-grid">
                {TIME_SLOTS.map((slot) => (
                  <button
                    type="button"
                    key={slot}
                    className={`time-slot ${timeSlot === slot ? 'active' : ''}`}
                    onClick={() => setTimeSlot(slot)}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="visit-type">Visit type</label>
              <select
                id="visit-type"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                <option value="in-person">In-Person Visit (100%)</option>
                <option value="video">Video Consultation (80% fee)</option>
              </select>
            </div>

            <div className="booking-total" aria-live="polite">
              <span>Payable fee: ₹{payableFee}</span>
              <strong>₹{payableFee}</strong>
            </div>

            {selectedDoctor && !selectedDoctor.isAvailable && (
              <div className="error-message" style={{ marginBottom: '12px' }}>
                Note: {selectedDoctor.name} is currently unavailable.
              </div>
            )}

            {error && (
              <div className="error-message" style={{ marginBottom: '12px' }}>
                {error}
              </div>
            )}

            {confirmedApptNo && (
              <div className="success-message" style={{ marginBottom: '12px' }}>
                <strong>Appointment booked!</strong> Reference No:{' '}
                <code>{confirmedApptNo}</code>.{' '}
                <Link to="/my-appointments" style={{ textDecoration: 'underline', fontWeight: 700 }}>
                  View My Appointments →
                </Link>
              </div>
            )}

            <button
              type="submit"
              className="confirm-booking-btn"
              disabled={booking || !doctorId}
            >
              {booking ? 'Processing...' : 'Confirm Appointment'}
            </button>

            <p className="booking-disclaimer">
              Slot availability and consultation fees are verified on the server.
            </p>
          </form>
        </aside>
      </section>
    </div>
  );
}
