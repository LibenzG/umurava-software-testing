import React from 'react';
import { Hammer, Heart, MapPin, Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand info */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-rwanda-green flex items-center justify-center text-white">
                <Hammer className="w-5 h-5 text-rwanda-yellow" />
              </div>
              <span className="font-extrabold text-xl text-white font-['Outfit']">UMURAVA</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Empowering Rwanda’s skilled artisans through verified digital identity, seamless booking, and transparent ratings.
            </p>
            <div className="flex items-center space-x-2 text-xs text-emerald-400 font-medium">
              <MapPin className="w-4 h-4" />
              <span>Kigali, Rwanda • Software Modeling Course Project</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase mb-4 font-['Outfit']">
              Explore Trades
            </h4>
            <ul className="space-y-2 text-sm">
              <li><span className="hover:text-white transition-colors cursor-pointer">Electrical Installation</span></li>
              <li><span className="hover:text-white transition-colors cursor-pointer">Plumbing & Drainage</span></li>
              <li><span className="hover:text-white transition-colors cursor-pointer">Carpentry & Cabinetry</span></li>
              <li><span className="hover:text-white transition-colors cursor-pointer">Masonry & Tiling</span></li>
              <li><span className="hover:text-white transition-colors cursor-pointer">Tailoring & Fashion</span></li>
            </ul>
          </div>

          {/* Academic Context */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase mb-4 font-['Outfit']">
              Academic Context
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>Adventist University of Central Africa</li>
              <li>Faculty of Information Technology</li>
              <li>Department of Software Engineering</li>
              <li>Software Modeling Course Project</li>
              <li className="pt-2 flex items-center space-x-1.5 text-rwanda-yellow font-medium">
                <Shield className="w-4 h-4" />
                <span>Formalizing Informal Labor</span>
              </li>
            </ul>
          </div>

          {/* Payment Methods & Verification */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase mb-4 font-['Outfit']">
              Trusted Rwandan Tech
            </h4>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Integrated with local mobile money protocols (MTN MoMo, Airtel Money) and verified National ID credentials.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-md bg-yellow-400/10 text-yellow-400 border border-yellow-400/20 text-xs font-semibold">
                MTN MoMo
              </span>
              <span className="px-2.5 py-1 rounded-md bg-red-400/10 text-red-400 border border-red-400/20 text-xs font-semibold">
                Airtel Money
              </span>
              <span className="px-2.5 py-1 rounded-md bg-emerald-400/10 text-emerald-400 border border-emerald-400/20 text-xs font-semibold">
                Cash on Completion
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-800 text-xs text-slate-400 flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
          <div>
            © {new Date().getFullYear()} Umurava Platform. Built for Rwandan Communities & Artisans.
          </div>
          <div className="flex items-center space-x-1">
            <span>Crafted with pride in</span>
            <span className="text-white font-medium">Kigali, Rwanda</span>
            <span>🇷🇼</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
