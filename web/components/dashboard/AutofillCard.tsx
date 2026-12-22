"use client";

import { useEffect, useMemo, useRef } from "react";
import { MousePointerClick, ShieldCheck } from "lucide-react";
import { useDashboard } from "./Dashboard";
import { Card } from "./shared";
import { bookmarkletHref, profileAutofillData } from "@/lib/autofill";

export default function AutofillCard() {
  const { profile, email, parsed } = useDashboard();
  const ref = useRef<HTMLAnchorElement>(null);
  const href = useMemo(() => bookmarkletHref(profileAutofillData(profile, email, parsed)), [profile, email, parsed]);

  // React blocks javascript: URLs in JSX, so the bookmark's href is set directly.
  useEffect(() => {
    ref.current?.setAttribute("href", href);
  }, [href]);

  return (
    <Card className="mt-5">
      <p className="eyebrow">One-click autofill</p>
      <p className="mt-1 font-serif text-xl text-ink">Fill any application form with one click</p>
      <p className="mt-1.5 max-w-2xl text-sm text-slate2">
        Works on Naukri, Wellfound, Indeed, LinkedIn Easy Apply and company forms (Greenhouse, Lever, Ashby, Workday). You
        sign in to those sites yourself; CareerNorth never sees your passwords and never presses Submit.
      </p>

      <ol className="mt-4 space-y-2 text-[13px] text-slate2">
        <li>
          <span className="font-medium text-ink">1.</span> Show your bookmarks bar (Ctrl+Shift+B, or Cmd+Shift+B on a Mac), then
          drag this button onto it:
        </li>
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <a
          ref={ref}
          onClick={(e) => {
            e.preventDefault();
            alert("Drag this button to your bookmarks bar, then click it on a job application form.");
          }}
          className="btn-primary cursor-grab gap-1.5"
          title="Drag me to your bookmarks bar"
        >
          <MousePointerClick className="h-4 w-4" /> CareerNorth Autofill
        </a>
        <span className="text-xs text-faint">Drag it again after you change your profile.</span>
      </div>
      <ol start={2} className="mt-4 space-y-2 text-[13px] text-slate2">
        <li>
          <span className="font-medium text-ink">2.</span> In an apply kit, press <span className="font-medium text-ink">Open application</span> (or
          Apply on company site). That copies the job&apos;s cover letter and answers for the autofill.
        </li>
        <li>
          <span className="font-medium text-ink">3.</span> On the form, click the bookmark. Filled fields turn green. Attach your
          resume PDF, check the answers, and press Submit.
        </li>
      </ol>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-faint">
        <ShieldCheck className="h-3.5 w-3.5" /> The bookmark only holds your application details (no passwords) and only fills
        empty fields.
      </p>
    </Card>
  );
}
