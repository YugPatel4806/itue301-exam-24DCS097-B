import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/api';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

function getAppointmentList(response) {
  if (Array.isArray(response)) return response;
  return response?.appointments || response?.data || [];
}

export default function MyAppointmentsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      try {
        setLoading(true);
        setError('');
        const response = await api.getMyAppointments();
        if (active) {
          setAppointments(getAppointmentList(response));
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (active) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAppointments();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (typeFilter === 'All' || a.visitType === typeFilter)
  );

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const response = await api.cancelAppointment(target._id);
      const updated = response.appointment || response;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Unable to cancel appointment.');
    }
  };

  return (
    <div className="appointments-page">
      <section className="appointments-heading">
        <div>
          <span className="section-kicker">PATIENT PORTAL</span>
          <h1>My Appointments</h1>
          <p>Manage and keep track of your healthcare visits.</p>
        </div>

        <Link to="/book" className="btn btn-primary">
          + Book Appointment
        </Link>
      </section>

      <section className="appointment-stat-grid">
        <div className="appointment-stat">
          <span>Total appointments</span>
          <strong>{appointments.length}</strong>
        </div>

        <div className="appointment-stat">
          <span>Active / Upcoming</span>
          <strong>
            {
              appointments.filter((a) =>
                ['booked', 'checked-in', 'in-consultation'].includes(a.status)
              ).length
            }
          </strong>
        </div>

        <div className="appointment-stat">
          <span>Completed</span>
          <strong>
            {appointments.filter((a) => a.status === 'completed').length}
          </strong>
        </div>

        <div className="appointment-stat">
          <span>Cancelled</span>
          <strong>
            {appointments.filter((a) => a.status === 'cancelled').length}
          </strong>
        </div>
      </section>

      <section className="appointment-list-panel">
        <div className="appointment-list-heading">
          <div>
            <h2>Appointment history</h2>
            <p>Filter your bookings by status or consultation mode.</p>
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  Status: {opt}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by visit type"
            >
              {VISIT_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  Type: {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {actionError && <div className="error-message">{actionError}</div>}

        {loading ? (
          <div className="loading-state">Loading your appointments...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : filteredAppointments.length === 0 ? (
          <div className="empty-state">
            <h3>No appointments found</h3>
            <p>Your appointments will appear here after booking.</p>
            <Link to="/book" className="btn btn-primary">
              Find a Doctor
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '18px',
            }}
          >
            {filteredAppointments.map((appointment) => (
              <AppointmentCard
                key={appointment._id}
                appointmentNo={appointment.appointmentNo}
                doctorName={appointment.doctorId?.name || 'Assigned Doctor'}
                date={appointment.date}
                timeSlot={appointment.timeSlot}
                visitType={appointment.visitType}
                status={appointment.status}
                fee={appointment.fee}
                onCancel={handleCancel}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
