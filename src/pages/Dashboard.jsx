import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { message, Status } from "../ui";
import Wallet from "../Wallet";
import { Row } from "../Lists";

async function loadData(role) {
  if (role === "SUPER_ADMIN") {
    const list = await api("/admin/saccos");
    const n = (s) => list.filter((x) => x.status === s).length;
    return { list, waiting: n("KYC_SUBMITTED"), verified: n("VERIFIED"), rejected: n("KYC_REJECTED"), suspended: n("SUSPENDED") };
  }
  if (role === "MEMBER") return api("/members/me/kyc");
  const kyc = await api("/sacco/kyc");
  if (kyc.sacco.status !== "VERIFIED") return { kyc };
  const count = (q) => api(`/sacco/members?pageSize=1${q}`).then((d) => d.total);
  const [total, waiting, verified] = await Promise.all([count(""), count("&kycStatus=SUBMITTED"), count("&kycStatus=VERIFIED")]);
  return { kyc, total, waiting, verified };
}

function Gauge({ done, of, text }) {
  const pct = of ? Math.round((done / of) * 100) : 0;
  const arc = { d: "M20 110 A90 90 0 0 1 200 110", fill: "none", strokeWidth: 18, strokeLinecap: "round", pathLength: 100 };
  return (
    <div className="panel text-center">
      <svg viewBox="0 0 220 125" className="mx-auto w-full max-w-72" role="img" aria-label={`${done} of ${of} ${text}`}>
        <path {...arc} stroke="#e4e7eb" />
        {pct > 0 && <path {...arc} stroke="#7650ff" strokeDasharray={`${pct} 100`} />}
        <text x="110" y="100" textAnchor="middle" fontSize="38" fill="currentColor">{pct}%</text>
      </svg>
      <p className="mt-2 text-gray-500">{done} of {of} {text}</p>
    </div>
  );
}

const Stat = ({ title, value, to, accent }) => (
  <Link to={to} className={`rounded-3xl border p-6 transition hover:-translate-y-1 hover:shadow-lg ${accent ? "border-leaf bg-leaf text-white" : "border-line bg-white"}`}>
    <p className="font-medium">{title}</p>
    <p className="mt-6 text-5xl">{value}</p>
  </Link>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { loadData(user.role).then(setData).catch((e) => setError(message(e))); }, [user.role]);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const [to, action] = { SUPER_ADMIN: ["/admin/invites", "+ Invite manager"], MEMBER: ["/member/kyc", "Open my KYC"],
    SACCO_MANAGER: data?.total !== undefined ? ["/sacco/invites", "+ Invite member"] : ["/sacco/kyc", "Open Sacco KYC"] }[user.role];

  let cards = null;
  if (data && user.role === "SUPER_ADMIN") {
    const all = data.list.length;
    cards = (<>
      <Stat title="Saccos in total" value={all} to="/admin/saccos" />
      <Stat title="Waiting for review" value={data.waiting} to="/admin/saccos" accent />
      <Gauge done={data.verified} of={all} text="Saccos verified" />
      <div className="grid gap-4 md:col-span-3 md:grid-cols-2">
        <Stat title="Rejected" value={data.rejected} to="/admin/saccos" />
        <Stat title="Suspended" value={data.suspended} to="/admin/saccos" />
      </div>
      <section className="panel md:col-span-3">
        <h2 className="mb-3 text-xl font-semibold">Saccos</h2>
        <ul className="space-y-2">
          {data.list.slice(0, 5).map((s) => <Row key={s.id} title={s.name ?? s.email} subtitle={s.saccoNumber}><Status value={s.status} /></Row>)}
        </ul>
        <Link className="mt-3 inline-block underline" to="/admin/saccos">View all</Link>
      </section>
    </>);
  } else if (data && user.role === "SACCO_MANAGER") {
    const { sacco, missingDocumentTypes } = data.kyc;
    cards = (<>
      <div className="panel">
        <p className="mb-3 text-xl">{sacco.name}</p>
        <Status value={sacco.status} />
        {sacco.kycRejectionReason && <p className="mt-3 text-red-700">{sacco.kycRejectionReason}</p>}
        <p className="mt-6 text-gray-500">{sacco.saccoNumber}</p>
      </div>
      {data.total === undefined
        ? <Stat title="Documents missing" value={missingDocumentTypes.length} to="/sacco/kyc" accent />
        : <><Stat title="Members to review" value={data.waiting} to="/sacco/members" accent />
            <Gauge done={data.verified} of={data.total} text="members verified" /></>}
    </>);
  } else if (data) {
    const steps = [["Personal details", !data.missing.profile], ["Documents", !data.missing.profile && !data.missing.documentTypes.length],
      ["Submitted", ["SUBMITTED", "VERIFIED"].includes(data.kycStatus)], ["Verified", data.kycStatus === "VERIFIED"]];
    cards = (<>
      <div className="panel">
        <p className="mb-3 text-xl">Your verification</p>
        <Status value={data.kycStatus} />
        <p className="mt-3 text-gray-600">{{ PENDING: "Add your details and documents, then submit.", SUBMITTED: "Your Sacco is reviewing your details.",
          VERIFIED: "You are verified.", REJECTED: "Fix the problem below and submit again." }[data.kycStatus]}</p>
        {data.rejectionReason && <p className="mt-3 text-red-700">Rejected: {data.rejectionReason}</p>}
      </div>
      <Gauge done={steps.filter((s) => s[1]).length} of={4} text="steps complete" />
      <ul className="panel space-y-4">
        {steps.map(([name, ok]) => <li key={name} className="flex justify-between">{name}<span className={ok ? "text-leaf" : "text-gray-400"}>{ok ? "✓ Done" : "To do"}</span></li>)}
      </ul>
    </>);
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl sm:text-5xl">{greeting}, {user.firstName ?? "Admin"}!</h1>
        <Link className="btn" to={to}>{action}</Link>
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!data && !error && <p>Loading your dashboard…</p>}
      <div className="grid gap-4 md:grid-cols-3">
        {data && user.role === "MEMBER" && <Wallet name="My savings wallet" verified={data.kycStatus === "VERIFIED"} />}
        {data && user.role === "SACCO_MANAGER" && <Wallet name={`${data.kyc.sacco.name} group wallet`} verified={data.kyc.sacco.status === "VERIFIED"} />}
        {cards}
      </div>
    </>
  );
}
