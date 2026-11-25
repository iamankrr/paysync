import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { KebabMenu } from "./KebabMenu";

export interface Contact {
  name: string;
  /** Email used to prefill the Send Money form */
  identifier: string;
}

interface Props {
  loading: boolean;
  contacts: Contact[];
}

const circle =
  "flex h-14 w-14 items-center justify-center rounded-full text-base font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

export function SendAgain({ loading, contacts }: Props) {
  return (
    <section aria-labelledby="send-again">
      <div className="flex items-center justify-between">
        <h2 id="send-again" className="text-lg font-bold text-navy dark:text-white">
          Send again
        </h2>
        <KebabMenu
          label="Send again options"
          items={[
            { label: "Send money", to: "/send" },
            { label: "Request money", to: "/requests" },
          ]}
        />
      </div>

      {loading ? (
        <div className="mt-4 flex gap-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 w-14 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-5">
          {contacts.map((c) => (
            <Link key={c.identifier} to={`/send?to=${encodeURIComponent(c.identifier)}`} className="flex w-16 flex-col items-center gap-2 text-center" title={`Send money to ${c.name}`}>
              <span className={`${circle} bg-brand-100 text-navy hover:bg-brand-200 dark:bg-brand-500/20 dark:text-brand-200`}>
                {c.name.charAt(0).toUpperCase()}
              </span>
              <span className="w-full truncate text-xs font-medium text-slate-700 dark:text-slate-300">{c.name.split(" ")[0]}</span>
            </Link>
          ))}
          <Link to="/send" className="flex w-16 flex-col items-center gap-2 text-center">
            <span className={`${circle} bg-navy text-white hover:bg-brand-700`}>
              <Search className="h-6 w-6" />
            </span>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Search</span>
          </Link>
        </div>
      )}
      {!loading && contacts.length === 0 && (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">People you pay will show up here for one-tap sending.</p>
      )}
    </section>
  );
}
