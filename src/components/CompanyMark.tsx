"use client";

import { useState } from "react";
import { airportCode, logoUrl } from "@/lib/logo";

type Props = { company: string; site?: string | null; className?: string };

/**
 * The company's logo, or its code on an airport sign. The code is there from the start, and the logo only covers it
 * once it has loaded, so a missing logo never leaves a hole. Not for screen readers: the name is always beside it.
 */
export function CompanyMark({ company, site, className = "" }: Props) {
  const logo = site ? logoUrl(site) : null;
  const [loaded, setLoaded] = useState<string | null>(null);
  const code = airportCode(company);
  if (!code) return null;
  return (
    <span aria-hidden className={`company-mark ${className}`}>
      {code}
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- Logo.dev's terms don't allow copies on our own server, and <Image> is a lot of code for one small picture
        <img
          src={logo}
          alt=""
          width={64}
          height={64}
          loading="lazy"
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setLoaded(logo); // it was here before our code was
          }}
          onLoad={() => setLoaded(logo)}
          className={loaded === logo ? "" : "opacity-0"}
        />
      ) : null}
    </span>
  );
}
