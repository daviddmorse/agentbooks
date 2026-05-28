export default function EmptyState({ title, message, action }) {
  return (
    <div className="text-center py-16 px-6">
      <div className="mx-auto w-12 h-12 rounded-full bg-navy-50 flex items-center justify-center mb-4">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F2137" strokeWidth="1.6">
          <path d="M3 7h18M3 12h18M3 17h18" />
        </svg>
      </div>
      <h3 className="text-base font-semibold text-navy">{title}</h3>
      {message && <p className="text-sm text-muted mt-1">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
