import React from 'react';
import type { Question } from './gameConfig';

export function BiomeBanner({ biome }: { biome: 'valley' | 'coast' | 'forest' | 'observatory' }) {
  if (biome === 'valley') {
    return (
      <svg viewBox="0 0 320 90" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="90" fill="#bae6fd" />
        <circle cx="270" cy="24" r="14" fill="#fde047" stroke="#0f172a" strokeWidth="2" />
        <path d="M0 70 Q70 38 150 65 T320 58 L320 90 L0 90 Z" fill="#4ade80" stroke="#0f172a" strokeWidth="2" />
        <line x1="160" y1="6" x2="188" y2="48" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="188" cy="48" r="9" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M132 48 Q160 60 188 48" fill="none" stroke="#0f172a" strokeDasharray="4 3" strokeWidth="2" />
      </svg>
    );
  }
  if (biome === 'coast') {
    return (
      <svg viewBox="0 0 320 90" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="90" fill="#e0f2fe" />
        <rect x="0" y="64" width="320" height="26" fill="#fde68a" />
        <path
          d="M0 54 Q30 38 60 54 T120 54 T180 54 T240 54 T300 54 L320 54 L320 90 L0 90 Z"
          fill="#0ea5e9"
          stroke="#0f172a"
          strokeWidth="2"
        />
        <polygon points="145,42 175,42 169,50 151,50" fill="#dc2626" stroke="#0f172a" strokeWidth="2" />
        <polygon points="160,22 160,42 173,37" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
      </svg>
    );
  }
  if (biome === 'forest') {
    return (
      <svg viewBox="0 0 320 90" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="90" fill="#dcfce7" />
        <polygon points="40,78 65,24 90,78" fill="#16a34a" stroke="#0f172a" strokeWidth="2" />
        <polygon points="230,78 258,20 286,78" fill="#15803d" stroke="#0f172a" strokeWidth="2" />
        <polygon points="135,68 160,22 185,68" fill="#bae6fd" stroke="#0f172a" strokeWidth="2.5" />
        <line x1="80" y1="45" x2="147" y2="45" stroke="#f59e0b" strokeWidth="3.5" />
        <line x1="173" y1="45" x2="232" y2="36" stroke="#ef4444" strokeWidth="2.5" />
        <line x1="173" y1="47" x2="232" y2="54" stroke="#0284c7" strokeWidth="2.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 90" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="90" fill="#e0f2fe" />
      <rect x="128" y="34" width="64" height="56" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
      <path d="M124 34 A36 28 0 0 1 196 34 Z" fill="#0284c7" stroke="#0f172a" strokeWidth="2" />
      <line x1="176" y1="22" x2="214" y2="8" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="248" cy="22" r="10" fill="#fde047" stroke="#0f172a" strokeWidth="2" />
    </svg>
  );
}

export function QuestionVisual({ question, sliderValue }: { question: Question; sliderValue: number | null }) {
  const v = question.visual;

  if (v === 'pendulum_motion') {
    return (
      <svg viewBox="0 0 420 175" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <rect x="110" y="10" width="200" height="12" rx="3" fill="#78350f" stroke="#0f172a" strokeWidth="2.5" />
        <line x1="210" y1="22" x2="210" y2="128" stroke="#94a3b8" strokeDasharray="5 4" strokeWidth="2" />
        <line x1="210" y1="22" x2="115" y2="112" stroke="#0f172a" strokeWidth="2.5" />
        <line x1="210" y1="22" x2="305" y2="112" stroke="#0f172a" strokeDasharray="4 4" strokeWidth="2" />
        <path d="M120 124 Q210 154 300 124" fill="none" stroke="#0284c7" strokeWidth="3" />
        <circle cx="115" cy="112" r="14" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="210" cy="128" r="12" fill="#e2e8f0" stroke="#0f172a" strokeDasharray="3 2" strokeWidth="2" />
        <circle cx="305" cy="112" r="12" fill="#fde68a" stroke="#0f172a" strokeDasharray="3 2" strokeWidth="2" />
        <text x="115" y="156" textAnchor="middle" fontWeight="800" fontSize="14" fill="#0f172a">A</text>
        <text x="210" y="166" textAnchor="middle" fontWeight="800" fontSize="14" fill="#0f172a">B (Setimbang)</text>
        <text x="305" y="156" textAnchor="middle" fontWeight="800" fontSize="14" fill="#0f172a">C</text>
      </svg>
    );
  }

  if (v === 'pendulum_sim') {
    const amp = Number(sliderValue ?? question.sliderConfig?.initial ?? 8);
    const pxShift = amp * 9;
    return (
      <svg viewBox="0 0 420 185" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <rect x="100" y="10" width="220" height="12" rx="3" fill="#78350f" stroke="#0f172a" strokeWidth="2.5" />
        <line x1="210" y1="22" x2="210" y2="128" stroke="#64748b" strokeDasharray="4 4" strokeWidth="2" />
        <line x1="210" y1="22" x2={210 - pxShift} y2="115" stroke="#0f172a" strokeWidth="3" />
        <line x1="210" y1="22" x2={210 + pxShift} y2="115" stroke="#0284c7" strokeDasharray="4 3" strokeWidth="2" />
        <circle cx={210 - pxShift} cy="115" r="13" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="210" cy="128" r="10" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
        <circle cx={210 + pxShift} cy="115" r="11" fill="#bae6fd" stroke="#0284c7" strokeWidth="2" />
        <line x1={210 - pxShift} y1="150" x2="210" y2="150" stroke="#dc2626" strokeWidth="3" />
        <text x={210 - pxShift / 2} y="170" textAnchor="middle" fontWeight="800" fontSize="13" fill="#dc2626">
          A = {amp} cm
        </text>
        <text x={210 - pxShift} y="143" textAnchor="middle" fontWeight="800" fontSize="12">A</text>
        <text x="210" y="152" textAnchor="middle" fontWeight="800" fontSize="12">B</text>
        <text x={210 + pxShift} y="143" textAnchor="middle" fontWeight="800" fontSize="12">C</text>
      </svg>
    );
  }

  if (v === 'transverse_diagram') {
    return (
      <svg viewBox="0 0 420 175" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <line x1="30" y1="85" x2="390" y2="85" stroke="#64748b" strokeDasharray="5 4" strokeWidth="2" />
        <path d="M40 85 Q82 20 125 85 T210 85 T295 85 T380 85" fill="none" stroke="#0284c7" strokeWidth="4.5" strokeLinecap="round" />
        <text x="82" y="34" textAnchor="middle" fontWeight="800" fontSize="12" fill="#0f172a">Bukit 1</text>
        <text x="167" y="142" textAnchor="middle" fontWeight="800" fontSize="12" fill="#0f172a">Lembah 1</text>
        <text x="252" y="34" textAnchor="middle" fontWeight="800" fontSize="12" fill="#0f172a">Bukit 2</text>
        <text x="337" y="142" textAnchor="middle" fontWeight="800" fontSize="12" fill="#0f172a">Lembah 2</text>
        <line x1="40" y1="162" x2="380" y2="162" stroke="#16a34a" strokeWidth="3" />
        <text x="210" y="157" textAnchor="middle" fontWeight="800" fontSize="13" fill="#15803d">Panjang Total = 12 meter</text>
      </svg>
    );
  }

  if (v === 'rope_wave_sim') {
    const freq = Number(sliderValue ?? question.sliderConfig?.initial ?? 3);
    const lambda = (12 / freq).toFixed(1).replace('.0', '');
    const startX = 35;
    const width = 350;
    let pathD = `M ${startX} 85`;
    for (let i = 0; i <= 140; i++) {
      const x = startX + (width * i) / 140;
      const y = 85 - 40 * Math.sin((i / 140) * Math.PI * 2 * freq);
      pathD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return (
      <svg viewBox="0 0 420 170" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <line x1="30" y1="85" x2="395" y2="85" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="2" />
        <path d={pathD} fill="none" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />
        <circle cx="35" cy="85" r="8" fill="#f59e0b" stroke="#0f172a" strokeWidth="2" />
        <rect x="20" y="140" width="380" height="24" rx="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
        <text x="210" y="156" textAnchor="middle" fontWeight="800" fontSize="12.5" fill="#0f172a">
          v = 12 m/s · Frekuensi f = {freq} Hz → Panjang gelombang λ = {lambda} m
        </text>
      </svg>
    );
  }

  if (v === 'mirror_angle') {
    return (
      <svg viewBox="0 0 420 185" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <rect x="60" y="145" width="300" height="12" fill="#94a3b8" stroke="#0f172a" strokeWidth="2.5" />
        <line x1="210" y1="20" x2="210" y2="145" stroke="#0f172a" strokeDasharray="6 4" strokeWidth="2" />
        <text x="210" y="15" textAnchor="middle" fontWeight="800" fontSize="12" fill="#0f172a">Garis Normal (N) · 90°</text>
        <line x1="78" y1="68" x2="210" y2="145" stroke="#dc2626" strokeWidth="3.5" />
        <polygon points="145,107 132,106 138,96" fill="#dc2626" />
        <line x1="210" y1="145" x2="342" y2="68" stroke="#0284c7" strokeWidth="3.5" />
        <polygon points="282,103 269,104 275,114" fill="#0284c7" />
        <text x="122" y="138" fontWeight="800" fontSize="13" fill="#dc2626">30° (ke cermin)</text>
        <text x="242" y="96" fontWeight="800" fontSize="13" fill="#0284c7">r = ?</text>
      </svg>
    );
  }

  if (v === 'refraction_sim') {
    const angleDeg = Number(sliderValue ?? question.sliderConfig?.initial ?? 30);
    const radI = (angleDeg * Math.PI) / 180;
    const radR = Math.asin(Math.sin(radI) / 1.33);
    const angleR = Math.round((radR * 180) / Math.PI);
    const x1 = 210 - Math.sin(radI) * 95;
    const y1 = 92 - Math.cos(radI) * 80;
    const x2 = 210 + Math.sin(radR) * 95;
    const y2 = 92 + Math.cos(radR) * 80;
    return (
      <svg viewBox="0 0 420 185" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <rect x="20" y="12" width="380" height="80" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
        <rect x="20" y="92" width="380" height="82" fill="#bae6fd" stroke="#0f172a" strokeWidth="2" />
        <text x="34" y="32" fontWeight="800" fontSize="12" fill="#475569">UDARA (Kurang Rapat)</text>
        <text x="34" y="162" fontWeight="800" fontSize="12" fill="#0369a1">AIR (Lebih Rapat)</text>
        <line x1="210" y1="16" x2="210" y2="170" stroke="#0f172a" strokeDasharray="5 4" strokeWidth="2" />
        <line x1={x1.toFixed(1)} y1={y1.toFixed(1)} x2="210" y2="92" stroke="#f59e0b" strokeWidth="4" />
        <line x1="210" y1="92" x2={x2.toFixed(1)} y2={y2.toFixed(1)} stroke="#dc2626" strokeWidth="4" />
        <text x="295" y="34" fontWeight="800" fontSize="12.5" fill="#b45309">Sudut datang i = {angleDeg}°</text>
        <text x="295" y="158" fontWeight="800" fontSize="12.5" fill="#dc2626">Sudut bias r = {angleR}°</text>
      </svg>
    );
  }

  if (v === 'eye_correction_sim') {
    const diopter = Number(sliderValue ?? question.sliderConfig?.initial ?? 0);
    const focusX = Math.min(350, Math.max(245, 265 - diopter * 30));
    const statusText =
      Math.abs(focusX - 325) <= 6
        ? 'TEPAT DI RETINA (Fokus Jelas!)'
        : focusX < 325
        ? 'DI DEPAN RETINA (Buram)'
        : 'DI BELAKANG RETINA (Buram)';
    return (
      <svg viewBox="0 0 420 185" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <rect x="92" y="45" width="12" height="90" rx="4" fill={diopter === 0 ? '#e2e8f0' : '#bae6fd'} stroke="#0f172a" strokeWidth="2" />
        <text x="98" y="36" textAnchor="middle" fontWeight="800" fontSize="11">
          {diopter === 0 ? 'Tanpa Lensa' : diopter < 0 ? `Cekung (${diopter} D)` : `Cembung (+${diopter} D)`}
        </text>
        <ellipse cx="250" cy="90" rx="85" ry="62" fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
        <ellipse cx="178" cy="90" rx="10" ry="34" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
        <path d="M320 42 A62 62 0 0 1 320 138" fill="none" stroke="#dc2626" strokeWidth="5" />
        <text x="352" y="94" fontWeight="800" fontSize="12" fill="#dc2626">Retina</text>
        <line x1="25" y1="68" x2="178" y2="68" stroke="#f59e0b" strokeWidth="3" />
        <line x1="25" y1="112" x2="178" y2="112" stroke="#f59e0b" strokeWidth="3" />
        <line x1="178" y1="68" x2={focusX} y2="90" stroke="#f59e0b" strokeWidth="3" />
        <line x1="178" y1="112" x2={focusX} y2="90" stroke="#f59e0b" strokeWidth="3" />
        <circle cx={focusX} cy="90" r="5" fill="#16a34a" stroke="#0f172a" strokeWidth="1.5" />
        <text x="210" y="174" textAnchor="middle" fontWeight="800" fontSize="12.5" fill="#0f172a">
          Titik Fokus: {statusText}
        </text>
      </svg>
    );
  }

  if (v === 'human_eye') {
    return (
      <svg viewBox="0 0 420 170" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <polygon points="40,125 40,55 56,55 48,40 32,55 40,55" fill="#16a34a" stroke="#0f172a" strokeWidth="2" />
        <text x="40" y="144" textAnchor="middle" fontWeight="800" fontSize="12">Benda</text>
        <ellipse cx="260" cy="85" rx="95" ry="60" fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
        <ellipse cx="182" cy="85" rx="11" ry="34" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" />
        <path d="M342 42 A58 58 0 0 1 342 128" fill="none" stroke="#dc2626" strokeWidth="5" />
        <line x1="48" y1="45" x2="182" y2="68" stroke="#f59e0b" strokeWidth="2.5" />
        <line x1="182" y1="68" x2="342" y2="105" stroke="#f59e0b" strokeWidth="2.5" />
        <line x1="48" y1="45" x2="342" y2="105" stroke="#0284c7" strokeDasharray="4 3" strokeWidth="2" />
        <text x="342" y="156" textAnchor="middle" fontWeight="800" fontSize="12" fill="#dc2626">Bayangan di Retina?</text>
      </svg>
    );
  }

  if (v === 'periscope_angle') {
    return (
      <svg viewBox="0 0 420 175" className="w-full max-h-[220px]" xmlns="http://www.w3.org/2000/svg">
        <path d="M120 28 L250 28 L250 145 L330 145 L330 118 L280 118 L280 56 L120 56 Z" fill="#fef3c7" stroke="#0f172a" strokeWidth="3" />
        <line x1="252" y1="28" x2="280" y2="56" stroke="#0284c7" strokeWidth="5" />
        <line x1="252" y1="118" x2="280" y2="145" stroke="#0284c7" strokeWidth="5" />
        <path d="M85 42 L266 42 L266 132 L350 132" fill="none" stroke="#dc2626" strokeWidth="3" strokeDasharray="6 3" />
        <text x="195" y="20" fontWeight="800" fontSize="12" fill="#0f172a">Sinar masuk mendatar</text>
        <text x="295" y="45" fontWeight="800" fontSize="12.5" fill="#0369a1">Sudut cermin = ?</text>
        <text x="355" y="136" fontWeight="800" fontSize="12" fill="#0f172a">Mata</text>
      </svg>
    );
  }

  const labelMap: Record<string, string> = {
    guitar_string: 'Simulasi Senar Gitar: f = n / t',
    swing_park: 'Simulasi Ayunan Taman: T = 1 / f',
    pendulum_mass: 'Uji Bandul: Massa Berbeda, Panjang Tali Sama',
    wave_terms: 'Istilah Pokok Getaran',
    boat_wave: 'Perahu Mengapung di Atas Ombak Pantai',
    wave_types: 'Klasifikasi Gelombang Alam',
    lake_wave: 'Gelombang Permukaan Danau: v = λ × f',
    space_sound: 'Ruang Hampa vs Medium Udara',
    pencil_glass: 'Pensil di Dalam Gelas Berisi Air',
    mirrors_daily: 'Cermin Datar, Cekung, Cembung & Baur',
    flat_mirror_dist: 'Jarak Benda & Bayangan pada Cermin Datar',
    concave_flash: 'Reflektor Lampu Senter',
    lup_bug: 'Mengamati Semut Menggunakan Lup (s < f)',
    optical_tools: 'Prinsip Kerja Alat Optik',
    microscope_zoom: 'Perbesaran Total Mikroskop: M_obj × M_ok',
  };

  return (
    <svg viewBox="0 0 420 110" className="w-full max-h-[140px]" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="8" width="404" height="94" rx="10" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
      <circle cx="54" cy="55" r="24" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
      <path d="M40 55 Q47 40 54 55 T68 55" fill="none" stroke="#0284c7" strokeWidth="3" />
      <text x="95" y="50" fontWeight="800" fontSize="14" fill="#0f172a">
        {labelMap[v] || 'Laboratorium Sains Virtual'}
      </text>
      <text x="95" y="72" fontWeight="600" fontSize="12" fill="#475569">
        Amati informasi pada soal &amp; gunakan petunjuk jika ragu.
      </text>
    </svg>
  );
}
