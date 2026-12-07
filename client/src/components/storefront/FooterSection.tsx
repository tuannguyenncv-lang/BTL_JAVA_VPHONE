import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { normalizeStoreInfo } from '../../utils/storefrontDefaults';
import { SmartImage } from '../SmartImage';

export function FooterSection() {
  const { cmsState, setActivePolicy, setIsBookingOpen } = useStore();
  const info = normalizeStoreInfo(cmsState.storeInfo);
  const { headerConfig, footerConfig } = info;

  return (
    <footer
      id="showroom"
      className="bg-[#1A1A18] text-[#F9F8F6] border-t border-[#2E2D2A]"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-white/10">
          {/* Column 1: Brand & Philosophy */}
          <div className="md:col-span-4 space-y-5">
            <div className="text-xl font-bold tracking-[0.22em] uppercase">
              {headerConfig.logoImage ? (
                <SmartImage
                  src={headerConfig.logoImage}
                  alt={info.brandName}
                  className="h-8 w-auto object-contain brightness-0 invert"
                />
              ) : (
                <>
                  <span className="text-[#9E1B1E]">{headerConfig.logoAccent}</span>
                  <span className="text-white">{headerConfig.logoRest}</span>
                </>
              )}
            </div>

            <p className="text-sm leading-[1.7] text-[#C8C5BE] max-w-sm">
              {info.philosophy}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {footerConfig.bookingButtonText && (
                <button
                  type="button"
                  onClick={() => setIsBookingOpen(true)}
                  className="px-4 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase bg-[#9E1B1E] hover:bg-[#7A1215] text-white transition-colors rounded-sm cursor-pointer whitespace-nowrap"
                >
                  {footerConfig.bookingButtonText}
                </button>
              )}
              {footerConfig.showAdminButton && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase border border-white/20 text-[#F9F8F6] hover:border-[#9E1B1E] hover:text-white transition-colors rounded-sm cursor-pointer whitespace-nowrap"
                >
                  <span>{footerConfig.adminButtonText}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Column 2: Showroom & Warranty Contact */}
          <div className="md:col-span-4 space-y-5">
            <h3 className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C8C5BE]">
              {footerConfig.showroomHeading}
            </h3>

            <div className="space-y-4 text-sm">
              {info.showrooms.map((room, idx) => (
                <div key={`${room.name}-${idx}`} className="space-y-1">
                  <p className="font-semibold text-white flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#9E1B1E] shrink-0 mt-0.5" />
                    <span>{room.name}</span>
                  </p>
                  <p className="text-xs text-[#C8C5BE] pl-6 leading-relaxed">
                    {room.address}
                  </p>
                </div>
              ))}

              <div className="pt-2 space-y-2 text-xs text-[#C8C5BE]">
                {info.hours && (
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#9E1B1E] shrink-0" />
                    <span>
                      {footerConfig.hoursPrefix} {info.hours}
                    </span>
                  </p>
                )}
                {info.hotline && (
                  <p className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#9E1B1E] shrink-0" />
                    <span>
                      {footerConfig.hotlinePrefix}{' '}
                      <strong className="text-white tabular-nums">
                        {info.hotline}
                      </strong>
                    </span>
                  </p>
                )}
                {info.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#9E1B1E] shrink-0" />
                    <span>
                      {footerConfig.emailPrefix} {info.email}
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Column 3: Policies & Links */}
          <div className="md:col-span-4 space-y-5">
            <h3 className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C8C5BE]">
              {footerConfig.policyHeading}
            </h3>

            <ul className="space-y-3">
              {info.policies.map((policy) => (
                <li key={policy.id}>
                  <button
                    type="button"
                    onClick={() => setActivePolicy(policy)}
                    className="group text-left w-full flex items-center justify-between py-2 border-b border-white/10 hover:border-[#9E1B1E] transition-colors cursor-pointer"
                  >
                    <span className="text-sm text-[#F9F8F6] group-hover:text-white transition-colors">
                      {policy.title}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#C8C5BE] group-hover:text-[#9E1B1E] transition-colors shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Quiet Copyright Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9B9890]">
          <p>{footerConfig.copyrightText}</p>
          <p>{footerConfig.paymentNote}</p>
        </div>
      </div>
    </footer>
  );
}
