import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="px-4 lg:px-8 py-24 flex flex-col items-center text-center">
      <h1
        className="font-display-condensed text-fg"
        style={{ fontSize: "min(240px, 28vw)" }}
      >
        404
      </h1>
      <p className="mt-4 text-[15px] text-muted max-w-[38ch]">
        This piece or page has moved out of the fitting room.
      </p>
      <Link href="/" className={buttonClasses({ variant: "primary", className: "mt-8" })}>
        Back to SELAVA
      </Link>
    </div>
  );
}
