/**
 * Standard Indian FSSAI-style Vegetarian indicator mark.
 */
export function VegBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center w-4 h-4 rounded-[3px] border-[1.5px] border-[#0F8A45] bg-white shrink-0 ${className}`}
      title="100% Vegetarian"
      aria-label="Vegetarian"
    >
      <span className="w-2 h-2 rounded-full bg-[#0F8A45]" />
    </span>
  );
}
