export function Attribution({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://www.coingecko.com/"
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-2 text-sm text-muted ${className}`}
    >
      <span>Data by CoinGecko</span>
      {/* official logo file, kept as an img so the mark is not rewritten */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/coingecko.svg" alt="CoinGecko" width={18} height={18} />
    </a>
  )
}
