import Link from "next/link";

export default function Brand() {
  return (
    <Link className="brand" href="/" aria-label="GetMyInvites home">
      <svg viewBox="0 0 50 44" fill="none" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
          <path d="M5 18 25 4l20 14v21H5z" fill="#fff6ed"/>
          <path d="M10 21V11h30v10M5 18l20 13 20-13M5 39l15-11m25 11L30 28"/>
          <path d="M25 26c-3-2.2-8-5.3-8-9a4.3 4.3 0 0 1 8-2 4.3 4.3 0 0 1 8 2c0 3.7-5 6.8-8 9Z" fill="currentColor" stroke="#fff6ed" strokeWidth="3" paintOrder="stroke"/>
        </g>
        <path d="M43 1q.5 5 5 5-4.5 0-5 5-.5-5-5-5 4.5 0 5-5M6 3q.5 4 4 4-3.5 0-4 4-.5-4-4-4 3.5 0 4-4" fill="#be842c"/>
      </svg>
      <span>GetMyInvites</span>
    </Link>
  );
}

export function Flourish() {
  return (
    <svg className="flourish" viewBox="0 0 92 26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 13h48m-1 0q21 0 34-4M66 12q-13 0-14-9 12 1 14 9ZM77 10Q67 10 66 1q10 1 11 9ZM69 12Q59 23 55 20q1-6 14-8ZM80 10Q75 23 68 23q2-10 12-13Z" />
      <path fill="currentColor" d="M83 9q6-2 7-6-7 0-7 6M38 13l4-2 4 2-4 2z"/>
    </svg>
  );
}
