import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Search,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { api } from '../api/api';
import { useAuth } from '../context/AuthContext';
import './DoctorPanel.css';

const NEXT_STATUS_ACTION = {
  booked: { label: 'Check In', next: 'checked-in', className: 'confirm' },
  'checked-in': {
    label: 'Start Consult',
    next: 'in-consultation',
    className: 'confirm',
  },
  'in-consultation': {
    label: 'Complete',
    next: 'completed',
    className: 'complete',
  },
};

const getPatientName = (appointment) =>
  appointment.patientId?.name || appointment.patientName || 'Patient';

const getDoctorName = (appointment) =>
  appointment.doctorId?.name || appointment.doctorName || 'Doctor';

const formatDate = (value) => {
  if (!value) return 'Date not available';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

export default function DoctorPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const [apptRes, docRes] = await Promise.all([
        api.getAllAppointments(),
        api.getDoctors(),
      ]);

      setAppointments(apptRes.appointments || []);
      setDoctors(docRes.doctors || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Unable to load doctor console.');
    } finally {
      setLoading(false);
    }
  }, [logout, navigate]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const counts = useMemo(
    () => ({
      total: appointments.length,
      booked: appointments.filter((a) => a.status === 'booked').length,
      active: appointments.filter((a) =>
        ['checked-in', 'in-consultation'].includes(a.status)
      ).length,
      completed: appointments.filter((a) => a.status === 'completed').length,
    }),
    [appointments]
  );

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const matchesFilter =
        activeFilter === 'all' || appointment.status === activeFilter;
      const search = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !search ||
        getPatientName(appointment).toLowerCase().includes(search) ||
        getDoctorName(appointment).toLowerCase().includes(search) ||
        String(appointment.appointmentNo || '').toLowerCase().includes(search);

      return matchesFilter && matchesSearch;
    });
  }, [appointments, activeFilter, searchTerm]);

  const advanceStatus = async (appointment, nextStatus) => {
    try {
      setUpdatingId(appointment._id);
      setError('');
      setSuccess('');

      const res = await api.advanceAppointmentStatus(appointment._id, nextStatus);
      const updated = res.appointment;

      setAppointments((current) =>
        current.map((item) => (item._id === updated._id ? updated : item))
      );
      setSuccess(
        `Appointment ${updated.appointmentNo} moved to ${updated.status}.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Could not update appointment status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleAvailability = async (doctorId) => {
    try {
      setError('');
      setSuccess('');
      const res = await api.toggleDoctorAvailability(doctorId);
      const updatedDoc = res.doctor;
      setDoctors((prev) =>
        prev.map((d) => (d._id === updatedDoc._id ? updatedDoc : d))
      );
      setSuccess(
        `${updatedDoc.name} marked as ${
          updatedDoc.isAvailable ? 'Available' : 'Unavailable'
        } (cache invalidated).`
      );
    } catch (err) {
      setError(err.message || 'Could not toggle availability.');
    }
  };

  return (
    <main className="doctor-dashboard">
      <section className="doctor-dashboard-header">
        <div>
          <span className="doctor-eyebrow">
            <Stethoscope size={15} />
            MEDISLOT DOCTOR PORTAL
          </span>
          <h1>Doctor Panel</h1>
          <p>
            Move patients forward through the visit lifecycle and manage specialist availability.
          </p>
        </div>

        <button
          type="button"
          className="doctor-refresh-button"
          onClick={loadWorkspace}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'doctor-spin' : ''} />
          Refresh
        </button>
      </section>

      <section className="doctor-stat-grid">
        <div className="doctor-stat-card">
          <div className="doctor-stat-icon blue">
            <CalendarDays size={21} />
          </div>
          <div>
            <span>Total Appointments</span>
            <strong>{counts.total}</strong>
          </div>
        </div>

        <div className="doctor-stat-card">
          <div className="doctor-stat-icon amber">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Booked (Waiting)</span>
            <strong>{counts.booked}</strong>
          </div>
        </div>

        <div className="doctor-stat-card">
          <div className="doctor-stat-icon green">
            <Activity size={21} />
          </div>
          <div>
            <span>Checked-In / Consult</span>
            <strong>{counts.active}</strong>
          </div>
        </div>

        <div className="doctor-stat-card">
          <div className="doctor-stat-icon purple">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Completed</span>
            <strong>{counts.completed}</strong>
          </div>
        </div>
      </section>

      <section className="doctor-appointments-section" style={{ marginBottom: '22px' }}>
        <div className="doctor-section-heading">
          <div>
            <h2>Specialist Availability (Cache Control)</h2>
            <p>Toggling availability updates MongoDB and clears the 60s doctors cache.</p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '12px',
          }}
        >
          {doctors.map((doc) => (
            <div
              key={doc._id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 14px',
                border: '1px solid #e5ebef',
                borderRadius: '10px',
                background: '#f8fafc',
              }}
            >
              <div>
                <strong style={{ display: 'block', fontSize: '0.92rem' }}>
                  {doc.name}
                </strong>
                <small style={{ color: '#71818c' }}>
                  {doc.specialization} · ₹{doc.consultationFee}
                </small>
              </div>
              <button
                type="button"
                className={`doctor-action ${doc.isAvailable ? 'cancel' : 'confirm'}`}
                onClick={() => toggleAvailability(doc._id)}
              >
                {doc.isAvailable ? 'Set Off Duty' : 'Set Available'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="doctor-appointments-section">
        <div className="doctor-section-heading">
          <div>
            <h2>Patient Status Updates</h2>
            <p>Forward-only progression: booked → checked-in → in-consultation → completed.</p>
          </div>

          <div className="doctor-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search patient, doctor, or MS#..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
        </div>

        <div className="doctor-filter-row">
          {[
            'all',
            'booked',
            'checked-in',
            'in-consultation',
            'completed',
            'cancelled',
          ].map((filter) => (
            <button
              type="button"
              key={filter}
              className={
                activeFilter === filter ? 'doctor-filter active' : 'doctor-filter'
              }
              onClick={() => setActiveFilter(filter)}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div className="doctor-message error-message">
            <XCircle size={17} />
            {error}
          </div>
        )}

        {success && (
          <div className="doctor-message success-message">
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        {loading ? (
          <div className="doctor-empty-state">
            <RefreshCw size={25} className="doctor-spin" />
            <h3>Loading appointments</h3>
            <p>Please wait while we retrieve your schedule.</p>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="doctor-empty-state">
            <CalendarDays size={30} />
            <h3>No appointments found</h3>
            <p>
              {searchTerm
                ? 'Try a different patient name or booking reference.'
                : 'Patient status updates will appear here as bookings arrive.'}
            </p>
          </div>
        ) : (
          <div className="doctor-table-wrapper">
            <table className="doctor-appointments-table">
              <thead>
                <tr>
                  <th>Booking No</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date &amp; Slot</th>
                  <th>Mode / Fee</th>
                  <th>Status</th>
                  <th>Next Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredAppointments.map((appointment) => {
                  const id = appointment._id;
                  const nextAction = NEXT_STATUS_ACTION[appointment.status];
                  const isUpdating = updatingId === id;

                  return (
                    <tr key={id}>
                      <td>
                        <code>{appointment.appointmentNo}</code>
                      </td>
                      <td>
                        <div className="doctor-patient-cell">
                          <div className="doctor-patient-avatar">
                            {getPatientName(appointment).charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <strong>{getPatientName(appointment)}</strong>
                            <small>{appointment.patientId?.phone || ''}</small>
                          </div>
                        </div>
                      </td>
                      <td>{getDoctorName(appointment)}</td>
                      <td>
                        {formatDate(appointment.date)} · {appointment.timeSlot}
                      </td>
                      <td>
                        {appointment.visitType} · ₹{appointment.fee}
                      </td>
                      <td>
                        <span className={`doctor-status ${appointment.status}`}>
                          {appointment.status}
                        </span>
                      </td>
                      <td>
                        <div className="doctor-action-buttons">
                          {nextAction ? (
                            <button
                              type="button"
                              className={`doctor-action ${nextAction.className}`}
                              disabled={isUpdating}
                              onClick={() =>
                                advanceStatus(appointment, nextAction.next)
                              }
                            >
                              {isUpdating ? 'Updating...' : nextAction.label}
                            </button>
                          ) : (
                            <small style={{ color: '#71818c' }}>
                              {appointment.status}
                            </small>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="doctor-dashboard-note">
        Signed-in doctor: {user?.name || 'Doctor'}
      </p>
    </main>
  );
}
