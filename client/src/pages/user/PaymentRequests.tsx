import RequestsPanel from "../../components/requests/RequestsPanel";

export default function PaymentRequests() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy dark:text-white">Payment Requests</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ask someone to pay you, or approve requests sent to you. Demo app, all payments are simulated.
        </p>
      </div>
      <RequestsPanel />
    </div>
  );
}
