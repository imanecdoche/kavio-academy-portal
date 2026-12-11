export default function ProgressBar({
  value = 0,
  barClassName = 'bg-[var(--accent)]',
  trackClassName = 'tactile-well',
  heightClass = 'h-2',
}) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div className={`w-full !rounded-full overflow-hidden ${trackClassName} ${heightClass}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ease-out ${barClassName}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
