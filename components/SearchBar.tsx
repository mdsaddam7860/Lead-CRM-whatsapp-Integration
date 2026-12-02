'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  Briefcase,
  Layers,
  Check,
  Loader2,
  Globe,
  Compass,
  SlidersHorizontal,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Grid,
  Building2,
  Sparkles,
  RefreshCw,
  X,
} from 'lucide-react';
import { LeadFilters } from '@/lib/types';
import { GEO_HIERARCHY, GeoCountry, GeoState, GeoDistrict } from '@/lib/geo-data';

interface SearchBarProps {
  onSearch: (params: { location: string; niche: string; deepSearch: boolean }) => void;
  filters: LeadFilters;
  onFilterChange: (newFilters: LeadFilters) => void;
  isLoading: boolean;
  totalResultsCount: number;
}

export interface NicheItem {
  id: string;
  name: string;
  shortName?: string;
  icon: string;
  category: string;
}

// Exactly 11 Main High-Yield Niches requested by User (Optimized with shortName for slider fit)
export const MAIN_11_NICHES: NicheItem[] = [
  { id: 'school', name: 'School', shortName: 'School', icon: '🏫', category: 'Education' },
  { id: 'dental', name: 'Dental Clinic', shortName: 'Dental', icon: '🦷', category: 'Healthcare' },
  { id: 'hospital', name: 'Hospital', shortName: 'Hospital', icon: '🏥', category: 'Healthcare' },
  { id: 'gym', name: 'Gym & Fitness', shortName: 'Gym & Fitness', icon: '🏋️', category: 'Fitness' },
  { id: 'real_estate', name: 'Real Estate', shortName: 'Real Estate', icon: '🏢', category: 'Property' },
  { id: 'coaching', name: 'Coaching Institute', shortName: 'Coaching', icon: '📚', category: 'Education' },
  { id: 'restaurant', name: 'Restaurant & Cafe', shortName: 'Restaurant', icon: '🍽️', category: 'Hospitality' },
  { id: 'hotel', name: 'Hotel & Resort', shortName: 'Hotel & Resort', icon: '🏨', category: 'Hospitality' },
  { id: 'interior', name: 'Interior Designer', shortName: 'Interior', icon: '🎨', category: 'Home & Decor' },
  { id: 'it_company', name: 'IT & Software Company', shortName: 'IT & Software', icon: '💻', category: 'Tech & B2B' },
  { id: 'law_firm', name: 'Law Firm & CA', shortName: 'Law & CA', icon: '⚖️', category: 'Professional' },
];

export const ALL_NICHES_BY_CATEGORY: Record<string, NicheItem[]> = {
  'Education & Learning': [
    { id: 'school', name: 'School', icon: '🏫', category: 'Education' },
    { id: 'coaching', name: 'Coaching Institute', icon: '📚', category: 'Education' },
    { id: 'college', name: 'College & University', icon: '🎓', category: 'Education' },
    { id: 'preschool', name: 'Play School & Daycare', icon: '🧸', category: 'Education' },
  ],
  'Healthcare & Medical': [
    { id: 'dental', name: 'Dental Clinic', icon: '🦷', category: 'Healthcare' },
    { id: 'hospital', name: 'Hospital', icon: '🏥', category: 'Healthcare' },
    { id: 'pathology', name: 'Pathology & Diagnostic Lab', icon: '🔬', category: 'Healthcare' },
    { id: 'eye_clinic', name: 'Eye & Dental Care', icon: '👁️', category: 'Healthcare' },
  ],
  'Hospitality & Dining': [
    { id: 'restaurant', name: 'Restaurant & Cafe', icon: '🍽️', category: 'Hospitality' },
    { id: 'hotel', name: 'Hotel & Resort', icon: '🏨', category: 'Hospitality' },
    { id: 'banquet', name: 'Banquet Hall & Event Lawn', icon: '🎉', category: 'Hospitality' },
    { id: 'bakery', name: 'Bakery & Sweets', icon: '🎂', category: 'Hospitality' },
  ],
  'Property & Construction': [
    { id: 'real_estate', name: 'Real Estate', icon: '🏢', category: 'Property' },
    { id: 'interior', name: 'Interior Designer', icon: '🎨', category: 'Property' },
    { id: 'architect', name: 'Architect & Construction', icon: '📐', category: 'Property' },
    { id: 'solar', name: 'Solar Panel & CCTV', icon: '☀️', category: 'Property' },
  ],
  'Fitness, Wellness & Retail': [
    { id: 'gym', name: 'Gym & Fitness', icon: '🏋️', category: 'Fitness' },
    { id: 'salon', name: 'Salon & Luxury Spa', icon: '💇', category: 'Beauty' },
    { id: 'car_dealership', name: 'Car Dealership & Garage', icon: '🚗', category: 'Auto' },
    { id: 'jewellery', name: 'Jewellery Showroom', icon: '💍', category: 'Retail' },
  ],
  'Professional & IT Services': [
    { id: 'it_company', name: 'IT & Software Company', icon: '💻', category: 'Professional' },
    { id: 'law_firm', name: 'Law Firm & CA', icon: '⚖️', category: 'Professional' },
    { id: 'marketing', name: 'Digital Marketing Agency', icon: '📈', category: 'Professional' },
    { id: 'logistics', name: 'Packers & Movers', icon: '📦', category: 'Professional' },
  ],
};

export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  filters,
  onFilterChange,
  isLoading,
  totalResultsCount,
}) => {
  // Cascading Selection State
  const [selectedCountryId, setSelectedCountryId] = useState<string>('IN');
  const [selectedStateId, setSelectedStateId] = useState<string>('UP');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('noida');
  const [selectedArea, setSelectedArea] = useState<string>('ALL');
  const [customArea, setCustomArea] = useState<string>('');
  const [isCustomAreaActive, setIsCustomAreaActive] = useState<boolean>(false);

  // Manual vs Cascading Mode
  const [targetingMode, setTargetingMode] = useState<'cascading' | 'manual'>('cascading');
  const [isGeoPanelOpen, setIsGeoPanelOpen] = useState<boolean>(true);

  // Search Parameters
  const [location, setLocation] = useState<string>('Noida, Uttar Pradesh');
  const [niche, setNiche] = useState<string>('School');
  const [deepSearch, setDeepSearch] = useState<boolean>(true);

  // 11 Main Niches Slider & Expanded View States
  const nicheSliderRef = React.useRef<HTMLDivElement>(null);
  const [isNichesExpanded, setIsNichesExpanded] = useState<boolean>(false);

  const scrollNiches = (direction: 'left' | 'right') => {
    if (nicheSliderRef.current) {
      const scrollAmount = direction === 'left' ? -220 : 220;
      nicheSliderRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Resolved Current Objects
  const currentCountry: GeoCountry =
    GEO_HIERARCHY.find((c) => c.id === selectedCountryId) || GEO_HIERARCHY[0];
  const currentState: GeoState =
    currentCountry.states.find((s) => s.id === selectedStateId) || currentCountry.states[0];
  const currentDistrict: GeoDistrict =
    currentState.districts.find((d) => d.id === selectedDistrictId) || currentState.districts[0];

  // Auto-compose Location String when Cascading selections change
  useEffect(() => {
    if (targetingMode !== 'cascading') return;

    let composed = '';
    if (isCustomAreaActive && customArea.trim()) {
      composed = `${customArea.trim()}, ${currentDistrict.name}, ${currentState.name}`;
    } else if (selectedArea && selectedArea !== 'ALL' && selectedArea !== 'CUSTOM') {
      composed = `${selectedArea}, ${currentDistrict.name}, ${currentState.name}`;
    } else {
      composed = `${currentDistrict.name}, ${currentState.name}`;
    }

    setLocation(composed);
  }, [
    selectedCountryId,
    selectedStateId,
    selectedDistrictId,
    selectedArea,
    customArea,
    isCustomAreaActive,
    targetingMode,
    currentDistrict.name,
    currentState.name,
  ]);

  // Country Change Handler
  const handleCountryChange = (cId: string) => {
    setSelectedCountryId(cId);
    const country = GEO_HIERARCHY.find((c) => c.id === cId) || GEO_HIERARCHY[0];
    const firstState = country.states[0];
    setSelectedStateId(firstState.id);
    const firstDistrict = firstState.districts[0];
    setSelectedDistrictId(firstDistrict.id);
    setSelectedArea('ALL');
    setIsCustomAreaActive(false);
  };

  // State Change Handler
  const handleStateChange = (sId: string) => {
    setSelectedStateId(sId);
    const state = currentCountry.states.find((s) => s.id === sId) || currentCountry.states[0];
    const firstDistrict = state.districts[0];
    setSelectedDistrictId(firstDistrict.id);
    setSelectedArea('ALL');
    setIsCustomAreaActive(false);
  };

  // District Change Handler
  const handleDistrictChange = (dId: string) => {
    setSelectedDistrictId(dId);
    setSelectedArea('ALL');
    setIsCustomAreaActive(false);
  };

  // Area Change Handler
  const handleAreaChange = (val: string) => {
    if (val === 'CUSTOM') {
      setIsCustomAreaActive(true);
      setSelectedArea('CUSTOM');
    } else {
      setIsCustomAreaActive(false);
      setSelectedArea(val);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim() || !niche.trim()) return;
    onSearch({ location: location.trim(), niche: niche.trim(), deepSearch });
  };

  const toggleLeadFilter = (key: keyof LeadFilters) => {
    if (typeof filters[key] === 'boolean') {
      onFilterChange({
        ...filters,
        [key]: !filters[key],
      });
    }
  };

  return (
    <div className="w-full glass-panel rounded-2xl p-4 border border-slate-800 shadow-xl space-y-3.5 animate-fade-in">
      {/* ================= HEADER CONTROL BAR ================= */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-slate-800/80 text-xs">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-white text-xs flex items-center gap-1.5">
              Precision Geo-Targeting Matrix
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Country → State → District → Area
              </span>
            </span>
          </div>
        </div>

        {/* Toggle Mode Button */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTargetingMode('cascading');
              setIsGeoPanelOpen(true);
            }}
            className={`px-2.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all ${
              targetingMode === 'cascading'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Cascading Selector</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTargetingMode('manual');
              setIsGeoPanelOpen(false);
            }}
            className={`px-2.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all ${
              targetingMode === 'manual'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-800'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Manual Free-Text</span>
          </button>

          <button
            type="button"
            onClick={() => setIsGeoPanelOpen(!isGeoPanelOpen)}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-800 transition-colors"
            title={isGeoPanelOpen ? 'Collapse Geo Selectors' : 'Expand Geo Selectors'}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isGeoPanelOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* ================= 4 CASCADING DROPDOWNS (COUNTRY > STATE > DISTRICT > AREA) ================= */}
      {isGeoPanelOpen && targetingMode === 'cascading' && (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-indigo-500/25 space-y-2.5 shadow-inner">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* 1. COUNTRY DROPDOWN */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Globe className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                <span>1. Target Country</span>
              </label>
              <div className="relative">
                <select
                  value={selectedCountryId}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full h-9 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer shadow-sm"
                >
                  {GEO_HIERARCHY.map((c) => (
                    <option key={c.id} value={c.id} className="dark:bg-slate-900 dark:text-white text-slate-900">
                      {c.flag} {c.name} ({c.code})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 2. STATE / PROVINCE DROPDOWN */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Building2 className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                <span>2. State / Region ({currentCountry.states.length})</span>
              </label>
              <div className="relative">
                <select
                  value={selectedStateId}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="w-full h-9 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all appearance-none cursor-pointer shadow-sm"
                >
                  {currentCountry.states.map((s) => (
                    <option key={s.id} value={s.id} className="dark:bg-slate-900 dark:text-white text-slate-900">
                      {s.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 3. DISTRICT / CITY DROPDOWN */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-pink-600 dark:text-pink-400" />
                <span>3. District / City ({currentState.districts.length})</span>
              </label>
              <div className="relative">
                <select
                  value={selectedDistrictId}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full h-9 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500 transition-all appearance-none cursor-pointer shadow-sm"
                >
                  {currentState.districts.map((d) => (
                    <option key={d.id} value={d.id} className="dark:bg-slate-900 dark:text-white text-slate-900">
                      {d.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 4. AREA / LOCALITY / SUB-ZONE DROPDOWN */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Compass className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>4. Area / Sub-zone ({currentDistrict.areas.length})</span>
              </label>
              <div className="relative">
                <select
                  value={selectedArea}
                  onChange={(e) => handleAreaChange(e.target.value)}
                  className="w-full h-9 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all appearance-none cursor-pointer shadow-sm"
                >
                  <option value="ALL" className="font-bold text-emerald-600 dark:text-emerald-400">
                    ⚡ All Areas (Entire District)
                  </option>
                  {currentDistrict.areas.map((area, idx) => (
                    <option key={idx} value={area} className="dark:bg-slate-900 dark:text-white text-slate-900">
                      📍 {area}
                    </option>
                  ))}
                  <option value="CUSTOM" className="font-bold text-amber-600 dark:text-amber-400">
                    ✏️ + Type Custom Area...
                  </option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Optional Custom Area Write-In Input */}
          {isCustomAreaActive && (
            <div className="flex items-center gap-2 pt-1.5 border-t border-slate-800 animate-fade-in">
              <span className="text-[11px] text-amber-400 font-semibold shrink-0">
                Type Custom Area/Street in {currentDistrict.name}:
              </span>
              <input
                type="text"
                value={customArea}
                onChange={(e) => setCustomArea(e.target.value)}
                placeholder="e.g. Sector 128, Metro Station Road, Chowk..."
                className="flex-1 h-8 bg-slate-950 border border-amber-500/50 rounded-lg px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setIsCustomAreaActive(false);
                  setSelectedArea('ALL');
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                title="Cancel custom area"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Active Target Breadcrumb */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400 border-t border-slate-800/60">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Target Scope:</span>
              <span className="font-bold text-white flex items-center gap-1">
                <span>{currentCountry.flag} {currentCountry.name}</span>
                <span className="text-slate-600">→</span>
                <span className="text-purple-300">{currentState.name}</span>
                <span className="text-slate-600">→</span>
                <span className="text-pink-300">{currentDistrict.name}</span>
                <span className="text-slate-600">→</span>
                <span className="text-emerald-300 font-extrabold">
                  {selectedArea === 'ALL'
                    ? 'All Areas'
                    : selectedArea === 'CUSTOM'
                    ? customArea || 'Custom Locality'
                    : selectedArea}
                </span>
              </span>
            </div>
            <span className="text-[10px] text-indigo-400">
              Auto-synced with Search Bar below
            </span>
          </div>
        </div>
      )}

      {/* ================= MAIN SEARCH FORM (LOCATION + NICHE + ACTION BUTTON) ================= */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* Target Location Input */}
        <div className="md:col-span-5 relative">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-indigo-400">
            <MapPin className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              if (targetingMode === 'cascading') {
                setTargetingMode('manual');
              }
            }}
            placeholder="Target City / Location (e.g. Sector 62, Noida, Uttar Pradesh)"
            required
            className="w-full h-11 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-24 text-xs sm:text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
          />
          {/* Quick Clear or Badge */}
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-slate-200 dark:border-slate-700 pointer-events-none">
              {targetingMode === 'cascading' ? 'Auto Target' : 'Custom Text'}
            </span>
          </div>
        </div>

        {/* Business Niche Input */}
        <div className="md:col-span-5 relative">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-purple-600 dark:text-purple-400">
            <Briefcase className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder="Business Category / Niche (e.g. School, Dental Clinic, Gym)"
            required
            className="w-full h-11 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 text-xs sm:text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all shadow-sm"
          />
        </div>

        {/* Search Leads Button */}
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Scanning...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4 shrink-0" />
                <span>Search Leads</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* ================= 11 MAIN NICHES COMPACT SLIDER & RIGHT SLIDE DRAWER ================= */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center gap-2">
          {/* Label Badge */}
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span className="hidden sm:inline">11 Main Niches:</span>
            <span className="sm:hidden">11 Niches:</span>
          </div>

          {/* Slide Left Button */}
          <button
            type="button"
            onClick={() => scrollNiches('left')}
            className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-800 flex items-center justify-center shrink-0 transition-all active:scale-95 shadow-sm cursor-pointer"
            title="Slide Niches Left"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {/* Scrollable Track for 11 Main Niches (Padded so left items NEVER go under) */}
          <div
            ref={nicheSliderRef}
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth py-1 px-2 flex-1 rounded-xl"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              scrollPaddingLeft: '14px',
              scrollPaddingRight: '14px',
            }}
          >
            {MAIN_11_NICHES.map((item) => {
              const isActive = niche.toLowerCase() === item.name.toLowerCase();
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setNiche(item.name)}
                  title={item.name}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-400 font-extrabold shadow-md shadow-purple-600/30 ring-2 ring-purple-400/40'
                      : 'bg-white dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-800 hover:text-slate-950 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/90 font-semibold'
                  }`}
                >
                  <span className="text-xs">{item.icon}</span>
                  <span>{item.shortName || item.name}</span>
                </button>
              );
            })}
          </div>

          {/* Slide Right Button */}
          <button
            type="button"
            onClick={() => scrollNiches('right')}
            className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-800 flex items-center justify-center shrink-0 transition-all active:scale-95 shadow-sm cursor-pointer"
            title="Slide Niches Right"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Toggle Right Slide Button (In Slide) */}
          <button
            type="button"
            onClick={() => setIsNichesExpanded(!isNichesExpanded)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer shadow-sm ${
              isNichesExpanded
                ? 'bg-red-500/20 text-red-200 border-red-500/40 hover:bg-red-500/30'
                : 'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-500/30 hover:border-purple-400'
            }`}
            title={isNichesExpanded ? 'Click to hide right slide' : 'Click to open right slide directory'}
          >
            {isNichesExpanded ? (
              <>
                <X className="w-3.5 h-3.5 text-red-400" />
                <span>Hide Right Slide</span>
              </>
            ) : (
              <>
                <Grid className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                <span className="hidden sm:inline">All Niches (11+) →</span>
                <span className="sm:hidden">11+ →</span>
              </>
            )}
          </button>
        </div>

        {/* ================= RIGHT SLIDE OVER DRAWER (OPENS FROM RIGHT, HIDES ON BUTTON CLICK) ================= */}
        {isNichesExpanded && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Dark Backdrop (Click to Hide Right Slide) */}
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-fade-in"
              onClick={() => setIsNichesExpanded(false)}
            />

            {/* Right Slide Panel */}
            <div className="relative z-10 w-full sm:w-[440px] md:w-[480px] h-full bg-slate-950/95 backdrop-blur-2xl border-l border-purple-500/40 shadow-2xl p-5 flex flex-col justify-between overflow-y-auto animate-slide-right-drawer">
              {/* Header with Prominent Hide Button */}
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">All Business Niches Directory</h3>
                    <p className="text-[11px] text-purple-300">11 Main + All Extended Categories</p>
                  </div>
                </div>

                {/* DEDICATED BUTTON: Click to Hide Right Slide */}
                <button
                  type="button"
                  onClick={() => setIsNichesExpanded(false)}
                  className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-500/40 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm"
                  title="Click to hide this right slide"
                >
                  <X className="w-4 h-4 text-red-400" />
                  <span>Hide Right Slide</span>
                </button>
              </div>

              {/* Scrollable Categories List */}
              <div className="py-4 space-y-4 flex-1 overflow-y-auto pr-1">
                {/* Quick 11 Main Niches Strip */}
                <div className="p-3 rounded-xl bg-slate-900/90 border border-purple-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>11 Main High-Yield Niches</span>
                    </span>
                    <span className="text-[10px] text-slate-400">1-Tap Select</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MAIN_11_NICHES.map((item) => {
                      const isActive = niche.toLowerCase() === item.name.toLowerCase();
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setNiche(item.name);
                            setIsNichesExpanded(false); // Immediately hides right slide!
                          }}
                          className={`text-xs px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                            isActive
                              ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-600/30 ring-2 ring-purple-400/40'
                              : 'bg-slate-950 text-slate-200 border-slate-800 hover:bg-slate-800 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <span>{item.icon}</span>
                          <span>{item.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Categorized Matrix Cards */}
                {Object.entries(ALL_NICHES_BY_CATEGORY).map(([category, items]) => (
                  <div
                    key={category}
                    className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-2"
                  >
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block border-b border-slate-800/60 pb-1.5">
                      {category}
                    </span>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {items.map((item) => {
                        const isActive = niche.toLowerCase() === item.name.toLowerCase();
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setNiche(item.name);
                              setIsNichesExpanded(false); // Immediately hides right slide!
                            }}
                            className={`text-xs px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                              isActive
                                ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-600/30'
                                : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white hover:border-slate-700'
                            }`}
                          >
                            <span>{item.icon}</span>
                            <span>{item.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom Footer Button to Hide Right Slide */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">
                  Active: <strong className="text-white">{niche}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setIsNichesExpanded(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close / Hide Right Slide</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= BOTTOM BAR (DEEP SCAN TOGGLE + QUALIFICATION FILTERS) ================= */}
      <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Deep Scan Toggle */}
        <label className="flex items-center gap-2 cursor-pointer select-none py-1.5 px-3 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 transition-colors shadow-sm">
          <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span className="text-xs text-slate-800 dark:text-slate-200 font-bold">Deep Scan Sub-zones</span>
          <input
            type="checkbox"
            checked={deepSearch}
            onChange={(e) => setDeepSearch(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-8 h-4 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600 relative"></div>
        </label>

        {/* Qualification Filters in 1 Clean Line */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 mr-1 hidden sm:inline">
            Filters:
          </span>

          <button
            type="button"
            onClick={() => toggleLeadFilter('noWebsite')}
            className={`text-xs px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              filters.noWebsite
                ? 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-200 border-red-300 dark:border-red-500/40 shadow-sm'
                : 'bg-white dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 font-semibold'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-red-500"></span>
            <span>No Website</span>
            {filters.noWebsite && <Check className="w-3 h-3 text-red-600 dark:text-red-400" />}
          </button>

          <button
            type="button"
            onClick={() => toggleLeadFilter('brokenWebsite')}
            className={`text-xs px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              filters.brokenWebsite
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-500/40 shadow-sm'
                : 'bg-white dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 font-semibold'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span>Broken Site</span>
            {filters.brokenWebsite && <Check className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
          </button>

          <button
            type="button"
            onClick={() => toggleLeadFilter('expiredDomain')}
            className={`text-xs px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              filters.expiredDomain
                ? 'bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-500/40 shadow-sm'
                : 'bg-white dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 font-semibold'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-orange-500"></span>
            <span>Expired Domain</span>
            {filters.expiredDomain && <Check className="w-3 h-3 text-orange-600 dark:text-orange-400" />}
          </button>

          <button
            type="button"
            onClick={() => toggleLeadFilter('poorSeo')}
            className={`text-xs px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              filters.poorSeo
                ? 'bg-yellow-100 dark:bg-yellow-950/60 text-yellow-800 dark:text-yellow-200 border-yellow-300 dark:border-yellow-500/40 shadow-sm'
                : 'bg-white dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 font-semibold'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
            <span>Poor SEO</span>
            {filters.poorSeo && <Check className="w-3 h-3 text-yellow-600 dark:text-yellow-400" />}
          </button>

          <button
            type="button"
            onClick={() => toggleLeadFilter('healthy')}
            className={`text-xs px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              filters.healthy
                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-500/40 shadow-sm'
                : 'bg-white dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 font-semibold'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Healthy</span>
            {filters.healthy && <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />}
          </button>
        </div>
      </div>
    </div>
  );
};
