import React from 'react';
import { useHadeStore } from '../../../store/useHadeStore';
import { lsGet } from '../../../lib/erpStorage';
import { formatRupiah } from '../../../lib/engines';

interface HaDeDashboardViewProps {
  onNavigate: (moduleId: string) => void;
}

/**
 * 1:1 React rewrite of dashboard_d7ad4db4.html (HaDe Panel - Dashboard)
 * Preserves exact 4 KPI cards, 2.2fr/1.4fr grid, Kontrak table, Absensi table,
 * right-side mini cards (Snapshot Gaji Bulan Ini & Notifikasi HR), and exact localStorage keys.
 */
export function HaDeDashboardView({ onNavigate }: HaDeDashboardViewProps) {
  const { employees, attendance, orders, settings } = useHadeStore();

  const todayISO = new Date().toISOString().slice(0, 10);
  const ym = todayISO.slice(0, 7);
  const bulanLabel = new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  // Exact keys from dashboard_d7ad4db4.html with graceful fallback to React store
  const lsKontrak = lsGet<Array<{
    nomor?: string;
    nomor_kontrak?: string;
    nik?: string;
    nama?: string;
    jabatan?: string;
    tgl_selesai?: string;
    status_manual?: string;
  }>>('karyawan_kontrak', []);

  const lsSlip = lsGet<Array<{ periode_awal?: string; status?: string; total_bersih?: number; total?: number }>>('karyawan_slip_gaji', []);
  const lsAbsensi = lsGet<Array<{ tanggal?: string; nik?: string; nama?: string; status?: string; jam_masuk?: string; jam_pulang?: string }>>('data_absensi', []);

  const activeEmployees = employees.filter((k) => (k.status || '').toLowerCase().includes('aktif'));

  // Build contract rows matching exact dashboard_d7ad4db4.html logic
  const today = new Date(`${todayISO}T00:00:00`);
  const contractSource =
    lsKontrak.length > 0
      ? lsKontrak
      : employees.map((e, i) => ({
          nomor: `PK-${e.contractType}-2026-${String(i + 1).padStart(3, '0')}`,
          nik: e.nik,
          nama: e.name,
          jabatan: e.role,
          tgl_selesai: e.contractType === 'PKWTT' ? '' : '2026-12-31',
          status_manual: e.status,
        }));

  let akanBerakhir = 0;
  const visibleContracts = contractSource
    .map((k) => {
      const end = k.tgl_selesai ? new Date(`${k.tgl_selesai}T00:00:00`) : null;
      let status = k.status_manual || 'Aktif';
      if (end && !Number.isNaN(end.getTime())) {
        if (today > end) status = 'Berakhir';
        else {
          const diff = (end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
          if (diff <= 30) status = 'Akan Berakhir';
        }
      }
      if (status === 'Akan Berakhir') akanBerakhir++;
      return {
        nomor: k.nomor || ('nomor_kontrak' in k ? k.nomor_kontrak : undefined) || '-',
        nik: k.nik || '',
        nama: k.nama || '',
        jabatan: k.jabatan || '',
        berakhir: k.tgl_selesai
          ? new Date(`${k.tgl_selesai}T00:00:00`).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })
          : '-',
        status,
      };
    })
    .filter((k) => k.status === 'Aktif' || k.status === 'Akan Berakhir');

  // Slip gaji final bulan ini
  let slipFinal = 0;
  let totalPayroll = 0;
  lsSlip.forEach((s) => {
    if (!s || !s.periode_awal) return;
    if (s.periode_awal.slice(0, 7) === ym && (s.status || '').toLowerCase() === 'final') {
      slipFinal++;
      totalPayroll += Number(s.total_bersih || s.total || 0);
    }
  });
  // Fallback estimate if no finalized slips saved yet
  const estPayroll = totalPayroll > 0 ? totalPayroll : activeEmployees.reduce((sum, e) => sum + e.baseSalary + e.allowance, 0);

  // Absensi hari ini
  const absensiRows =
    lsAbsensi.filter((a) => a.tanggal === todayISO).length > 0
      ? lsAbsensi.filter((a) => a.tanggal === todayISO).slice(0, 40)
      : attendance.map((a) => ({
          nik: a.nik,
          nama: a.name,
          status: a.status,
          jam_masuk: a.clockIn,
          jam_pulang: a.clockOut || '-',
        }));

  // Notifikasi HR (exact wording from dashboard_d7ad4db4.html)
  const notifs: string[] = [];
  if (akanBerakhir > 0) notifs.push(`🔔 ${akanBerakhir} kontrak akan berakhir ≤30 hari.`);
  if (slipFinal === 0 && estPayroll > 0) notifs.push('⚠️ Slip bulan ini belum difinalkan.');
  if (notifs.length === 0) notifs.push('✅ Tidak ada alert kritis. Sistem berjalan normal.');

  return (
    <div className="space-y-2.5 text-[12px]">
      {/* SUMMARY CARDS (4 exact cards matching dashboard_d7ad4db4.html) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div
          onClick={() => onNavigate('daftar_karyawan')}
          className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition cursor-pointer"
        >
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Total Karyawan Aktif</div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
            {activeEmployees.length}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Termasuk tetap &amp; kontrak</div>
        </div>

        <div
          onClick={() => onNavigate('kontrak')}
          className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition cursor-pointer"
        >
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Kontrak Akan Berakhir</div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
            {akanBerakhir}
          </div>
          <div className="text-[10px] mt-0.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] bg-indigo-500/10 text-slate-600 dark:text-slate-300 font-semibold">
              ≤30 hari
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('slip_gaji')}
          className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition cursor-pointer"
        >
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Slip Gaji Final Bulan Ini</div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
            {slipFinal}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Status: Final / SG-KHI/...</div>
        </div>

        <div
          onClick={() => onNavigate('rekap_gaji')}
          className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-3 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition cursor-pointer"
        >
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Total Payroll Perkiraan</div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
            {formatRupiah(estPayroll)}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Gaji + tunjangan - potongan</div>
        </div>
      </section>

      {/* MAIN GRID: 2.2fr / 1.4fr exact proportions */}
      <section className="grid grid-cols-1 lg:grid-cols-[2.2fr_1.4fr] gap-2.5 items-start">
        {/* LEFT: 2 TABLES */}
        <div className="space-y-2.5 min-w-0">
          {/* Kontrak Aktif & Akan Berakhir */}
          <div className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-2.5 shadow-sm">
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                Kontrak Aktif &amp; Akan Berakhir
              </span>
              <span className="text-[9px] text-slate-500 dark:text-slate-400">Sumber: karyawan_kontrak</span>
            </div>
            <div className="rounded-xl border border-slate-200/90 dark:border-[#111827] overflow-auto max-h-[210px]">
              <table className="w-full border-collapse text-[10px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#020817] text-slate-500 dark:text-slate-400">
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827] whitespace-nowrap">No. Kontrak</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827] whitespace-nowrap">NIK</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827] whitespace-nowrap">Nama</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827] whitespace-nowrap">Jabatan</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827] whitespace-nowrap">Berakhir</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827] whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleContracts.map((k, idx) => (
                    <tr
                      key={`${k.nik}-${idx}`}
                      className="even:bg-slate-50/80 dark:even:bg-[#020817] border-b border-slate-100 dark:border-[#111827] whitespace-nowrap"
                    >
                      <td className="py-1.5 px-2 font-mono">{k.nomor}</td>
                      <td className="py-1.5 px-2 font-mono">{k.nik}</td>
                      <td className="py-1.5 px-2 font-semibold">{k.nama}</td>
                      <td className="py-1.5 px-2">{k.jabatan}</td>
                      <td className="py-1.5 px-2 font-mono">{k.berakhir}</td>
                      <td className="py-1.5 px-2">
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                            k.status === 'Akan Berakhir'
                              ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {k.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Absensi Hari Ini */}
          <div className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-2.5 shadow-sm">
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100">Absensi Hari Ini</span>
              <span className="text-[9px] text-slate-500 dark:text-slate-400">Sumber: data_absensi</span>
            </div>
            <div className="rounded-xl border border-slate-200/90 dark:border-[#111827] overflow-auto max-h-[180px]">
              <table className="w-full border-collapse text-[10px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#020817] text-slate-500 dark:text-slate-400">
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827]">NIK</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827]">Nama</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827]">Status</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827]">Jam Masuk</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-b border-slate-200 dark:border-[#111827]">Jam Pulang</th>
                  </tr>
                </thead>
                <tbody>
                  {absensiRows.map((a, idx) => (
                    <tr key={`${a.nik}-${idx}`} className="even:bg-slate-50/80 dark:even:bg-[#020817] border-b border-slate-100 dark:border-[#111827]">
                      <td className="py-1.5 px-2 font-mono">{a.nik}</td>
                      <td className="py-1.5 px-2 font-semibold">{a.nama}</td>
                      <td className="py-1.5 px-2">{a.status || 'Hadir'}</td>
                      <td className="py-1.5 px-2 font-mono">{a.jam_masuk || '-'}</td>
                      <td className="py-1.5 px-2 font-mono">{a.jam_pulang || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT: MINI PANELS (exact dashboard_d7ad4db4.html right column) */}
        <div className="space-y-2.5">
          <div className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-3 shadow-sm text-[10.5px]">
            <div className="flex items-center justify-between font-bold text-slate-900 dark:text-slate-100 mb-1.5">
              <span>Snapshot Gaji Bulan Ini</span>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">{bulanLabel}</span>
            </div>
            <div className="space-y-1 text-slate-700 dark:text-slate-300">
              <div>Total slip final: <strong>{slipFinal}</strong></div>
              <div>Perkiraan total payroll: <strong>{formatRupiah(estPayroll)}</strong></div>
              <div className="text-slate-500 dark:text-slate-400">
                Detail lengkap di modul{' '}
                <button onClick={() => onNavigate('rekap_gaji')} className="text-blue-600 dark:text-blue-400 underline cursor-pointer">
                  Rekap Gaji
                </button>.
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-3 shadow-sm text-[10.5px]">
            <div className="flex items-center justify-between font-bold text-slate-900 dark:text-slate-100 mb-1.5">
              <span>Notifikasi HR</span>
              <span className="text-[9px] font-normal text-slate-500 dark:text-slate-400">Auto dari data</span>
            </div>
            <div className="space-y-1 text-slate-700 dark:text-slate-300">
              {notifs.map((n, i) => (
                <div key={i}>{n}</div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#020817] border border-slate-200/90 dark:border-[#111827] rounded-2xl p-3 shadow-sm text-[10.5px]">
            <div className="flex items-center justify-between font-bold text-slate-900 dark:text-slate-100 mb-2">
              <span>Menu Utama</span>
              <span className="text-[9px] font-normal text-slate-500 dark:text-slate-400">{settings.brandName}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {[
                ['daftar_karyawan', '📋 Daftar Karyawan'],
                ['kontrak', '📝 Kontrak'],
                ['absensi', '⏱️ Absensi'],
                ['rekap_gaji', '💰 Gaji & Slip'],
                ['sablon_pesanan', '🖨️ Produksi Sablon'],
                ['kasir', '📦 Kasir (POS)'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => onNavigate(id)}
                  className="text-left px-2.5 py-1.5 rounded-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 font-semibold cursor-pointer transition truncate"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-center text-[9px] text-slate-400 dark:text-slate-500 pt-1">
            Made with ♡ by Vicksi
          </div>
        </div>
      </section>
    </div>
  );
}
