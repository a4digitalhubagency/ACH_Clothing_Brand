/** The logo with a quiet "Admin" beside it, so the owner always knows which side of the shop they're on. */
export function AdminMark() {
  return (
    <div className="flex items-center gap-3">
      <span className="display text-[20px] leading-none tracking-[0.18em]">UPSCALE</span>
      <span className="eyebrow ml-1 border-l border-ink/15 pl-3 text-[10px] text-stone">Admin</span>
    </div>
  );
}
