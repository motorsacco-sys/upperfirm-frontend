// No balances yet: the API has no savings, loans or ledger endpoints.
export default function Wallet({ name, verified }) {
  return (
    <section className="wallet md:col-span-3" aria-label="Wallet">
      <p className="text-sm opacity-80">{name}</p>
      <p className="mt-4 text-4xl font-medium">KES —</p>
      <p className="mt-1 opacity-80">{verified ? "Your wallet is coming soon." : "Finish verification to get ready for your wallet."}</p>
      <ul className="mt-5 flex flex-wrap gap-2 text-sm">
        {["Save", "Borrow", "Statement"].map((t) => <li key={t} className="rounded-full bg-white/15 px-4 py-2">{t} · soon</li>)}
      </ul>
    </section>
  );
}
