const STATUS_COLOR_MAP = {
  booked: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  'checked-in': { bg: '#f0fdfa', color: '#0f766e', border: '#99f6e4' },
  'in-consultation': { bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' },
  completed: { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  cancelled: { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' },
};

const formatDateDDMMYYYY = (rawDate) => {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

const getDoctorInitials = (name = '') => {
  const parts = name.replace(/^Dr\.\s*/i, '').trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase() || 'DR';
};

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const pillColors = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;

  return (
    <article className="appointment-card">
      <div className="card-header">
        <div className="doctor-ident">
          <div className="doc-avatar" aria-hidden="true">
            {getDoctorInitials(doctorName)}
          </div>
          <div>
            <span className="appt-no">{appointmentNo}</span>
            <h3 className="doctor-title">{doctorName}</h3>
          </div>
        </div>

        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span
            className="status-pill"
            style={{
              backgroundColor: pillColors.bg,
              color: pillColors.color,
              borderColor: pillColors.border,
            }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="card-details">
        <div className="detail-item">
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Visit Type</span>
          <span className="detail-value">{visitType}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Consultation Fee</span>
          <span className="detail-value fee-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-danger-soft btn-sm"
            onClick={() => onCancel && onCancel(appointmentNo)}
          >
            Cancel Appointment
          </button>
        </div>
      )}
    </article>
  );
}
