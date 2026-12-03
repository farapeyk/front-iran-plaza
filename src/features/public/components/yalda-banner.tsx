"use client";

import { useEffect, useState } from "react";

const asset = "/campaigns/yalda/";
const destination = "https://yalda.naghshafarinnovin.ir/";
const digits = ["۱", "۲", "۳", "۴", "۵", "۶"];

export function YaldaBanner() {
  const [month, setMonth] = useState<string | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;

    function count(index = 0) {
      if (reducedMotion.matches) {
        setMonth(null);
        return;
      }
      setMonth(digits[index]);
      timer = setTimeout(() => count((index + 1) % digits.length), index === 5 ? 5000 : 180);
    }

    function restart() {
      clearTimeout(timer);
      count();
    }

    reducedMotion.addEventListener("change", restart);
    count();
    return () => {
      clearTimeout(timer);
      reducedMotion.removeEventListener("change", restart);
    };
  }, []);

  return (
    <a className="yalda" href={destination} aria-label="جشنواره یلدایی ایران پلازا؛ مشاهدهٔ پیشنهادها">
      <span className="yalda__row">
        <span className="yalda__brands" style={{ "--brands-art": `url('${asset}brands.webp')` } as React.CSSProperties}>
          {/* The supplied artwork is already a compressed WebP and must keep its exact proportions. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${asset}brands.webp`} alt="نقش‌آفرین نوین و ایران پلازا" />
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="yalda__pomegranate" src={`${asset}pomegranate.webp`} alt="" />
        <span className="yalda__message">
          <span className="yalda__headline" style={{ "--headline-art": `url('${asset}headline.webp')` } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${asset}headline.webp`} alt="چله طلایی ایران پلازا" />
          </span>
          <span className="yalda__offer">
            <svg className="yalda__offer-art" viewBox="0 0 660 89" role="img" aria-label="به جای ۱ دقیقه، ۶ ماه بیشتره!">
              <image href={`${asset}offer.webp`} width="660" height="89" />
              <defs>
                <linearGradient id="yalda-minute-gold" x2="0" y2="1"><stop stopColor="#fbeec6" /><stop offset="1" stopColor="#f6df9e" /></linearGradient>
                <linearGradient id="yalda-month-red" x2="0" y2="1"><stop stopColor="#970100" /><stop offset="1" stopColor="#8b0100" /></linearGradient>
              </defs>
              <rect x="454" y="13" width="48" height="61" fill="url(#yalda-minute-gold)" />
              <text x="478" y="60" fill="#171008" fontFamily="Tahoma, Arial, sans-serif" fontSize="54" fontWeight="900" textAnchor="middle" aria-hidden="true">۱</text>
              {month && <g className={`yalda__month-counter${month === "۶" ? " yalda__month-counter--six" : ""}`} aria-hidden="true">
                <rect x="270" y="16" width="38" height="53" fill="url(#yalda-month-red)" />
                <text x="289" y="61" fill="#ffeb00" fontFamily="Tahoma, Arial, sans-serif" fontSize="54" fontWeight="900" textAnchor="middle">{month}</text>
              </g>}
            </svg>
          </span>
        </span>
        <span className="yalda__cta">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${asset}cta.webp`} alt="کسب‌وکارتو ویترین کن" />
          <svg className="yalda__cta-neon" viewBox="0 0 660 147" aria-hidden="true">
            <rect x="4" y="12" width="652" height="124" rx="62" pathLength="100" />
            <image className="yalda__cta-label" width="660" height="147" href={`${asset}neon.webp`} />
          </svg>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="yalda__decor" src={`${asset}decor.webp`} alt="" />
      </span>
    </a>
  );
}
