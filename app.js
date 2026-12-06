/* =====================================================================
   TitipCerita Admin - app.js (dipakai semua halaman)
   Bagian: 1) utilitas  2) toast & modal  3) data/panel tiap halaman
           4) mesin tabel (filter, pilih baris, panel)  5) pengaturan
   Data hanya demo (disimpan di sessionStorage, hilang saat tab ditutup).
   ===================================================================== */
(() => {
'use strict';

/* ---------- 1. Utilitas ---------- */
const $  = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const now = () => { const d = new Date(); return `18 Okt · ${pad(d.getHours())}.${pad(d.getMinutes())}`; };
const rp  = n => 'Rp' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const icons = () => { if (window.lucide) window.lucide.createIcons(); };
const STORE = 'tc-demo-v1:';

const ACTIVE   = ['bg-[#E6F4EA]', 'text-[#166534]', 'border-[#b2dfcc]'];
const INACTIVE = ['bg-white', 'text-gray-600', 'border-gray-300', 'hover:bg-gray-50'];

const BADGE = {
    indigo: 'bg-[#EEF2FF] text-[#3730A3]', pink: 'bg-[#FEF2F2] text-[#991B1B]',
    green:  'bg-[#E6F4EA] text-[#166534]', amber: 'bg-[#FEF3C7] text-[#92400E]'
};
const badge = (t, tone, mb = 'mb-6') => `<span class="inline-block ${BADGE[tone]} text-xs font-semibold px-3 py-1.5 rounded-md ${mb}">${esc(t)}</span>`;
const info  = (l, v, w = 'w-24', vc = 'font-medium') => `<div class="flex"><span class="${w} shrink-0 text-gray-500">${l}</span><span class="${vc}">${v}</span></div>`;
const two   = (a, b, cls = 'font-semibold text-gray-900') => `<p class="${cls}">${a}</p><p class="text-gray-500 text-xs mt-1">${b}</p>`;
const note  = (title, text, tone = 'gray') => {
    const c = tone === 'green' ? 'bg-[#E6F4EA] border-[#b2dfcc]' : tone === 'pink' ? 'bg-[#FEF2F2] border-[#FECACA]' : 'bg-gray-50 border-gray-200';
    return `<div class="${c} border rounded-xl p-4 mb-6"><h4 class="font-bold text-gray-900 mb-1">${title}</h4><p class="text-sm text-gray-700 leading-relaxed">${text}</p></div>`;
};
const btn = (kind, act, label, { disabled = false, py = 'py-2.5', full = false } = {}) => {
    const base = { primary: 'bg-[#A5B4FC] text-gray-900 hover:bg-[#818CF8]',
                   ghost:   'border border-gray-300 text-gray-800 hover:bg-gray-50',
                   danger:  'bg-[#FEE2E2] text-[#991B1B] hover:bg-red-200' }[kind];
    return `<button type="button" data-act="${act}" ${disabled ? 'disabled aria-disabled="true"' : ''} class="${full ? 'w-full' : 'flex-[1_1_calc(50%_-_6px)] min-w-max'} ${base} text-[13px] font-semibold whitespace-nowrap px-3 ${py} rounded-lg transition-colors ${disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}">${label}</button>`;
};

/* ---------- 2. Toast & modal ---------- */
function toast(msg) {
    let box = $('#toast-box');
    if (!box) {
        box = document.createElement('div');
        box.id = 'toast-box';
        box.setAttribute('aria-live', 'polite');
        box.className = 'fixed bottom-6 right-6 z-50 flex flex-col gap-3';
        document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.setAttribute('role', 'status');
    t.className = 'flex items-start gap-3 bg-white border border-gray-200 shadow-lg rounded-xl px-4 py-3 text-sm max-w-sm';
    t.innerHTML = '<span class="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-[#E6F4EA] text-[#166534] text-xs font-bold flex items-center justify-center" aria-hidden="true">✓</span><span></span>';
    t.lastChild.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.remove(), 4000);
}

let lastFocus = null;
function onEsc(e) { if (e.key === 'Escape') closeModal(); }
function closeModal() {
    const o = $('#modal-overlay');
    if (!o) return;
    o.remove();
    document.removeEventListener('keydown', onEsc);
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
}
function openModal({ title, message = '', body = '', fields = [], confirmText = 'Simpan', cancelText = 'Batal', tone = 'primary', onConfirm = null }) {
    closeModal();
    lastFocus = document.activeElement;
    const fieldHtml = f => {
        const id = 'mf-' + f.name;
        const label = `<label for="${id}" class="block text-xs text-gray-500 mb-1">${esc(f.label)}${f.required ? ' <span class="text-red-500">*</span>' : ''}</label>`;
        const input = f.type === 'select'
            ? `<select id="${id}" data-field="${f.name}" class="w-full border border-gray-300 rounded-lg p-2.5 text-sm bg-white focus:outline-none focus:border-[#A5B4FC] focus:ring-1 focus:ring-[#A5B4FC]">${f.options.map(o => `<option value="${esc(o.value)}" ${o.disabled ? 'disabled' : ''}>${esc(o.label)}</option>`).join('')}</select>`
            : `<textarea id="${id}" data-field="${f.name}" rows="3" placeholder="${esc(f.placeholder || '')}" class="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:border-[#A5B4FC] focus:ring-1 focus:ring-[#A5B4FC]"></textarea>`;
        return `<div>${label}${input}${f.hint ? `<p class="text-xs text-gray-400 mt-1">${esc(f.hint)}</p>` : ''}<p class="text-xs text-red-600 mt-1 hidden" data-error="${f.name}">${esc(f.label)} wajib diisi.</p></div>`;
    };
    const confirmCls = tone === 'danger' ? 'bg-[#FEE2E2] text-[#991B1B] hover:bg-red-200' : 'bg-[#A5B4FC] text-gray-900 hover:bg-[#818CF8]';
    const o = document.createElement('div');
    o.id = 'modal-overlay';
    o.className = 'fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-4';
    o.innerHTML = `
        <div role="dialog" aria-modal="true" aria-labelledby="modal-title" class="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <h3 id="modal-title" class="text-xl font-bold">${esc(title)}</h3>
            ${message ? `<p class="text-sm text-gray-600 mt-2 leading-relaxed">${esc(message)}</p>` : ''}
            ${body}
            ${fields.length ? `<div class="mt-4 space-y-4">${fields.map(fieldHtml).join('')}</div>` : ''}
            <div class="mt-6 flex gap-3">
                <button type="button" data-modal-cancel class="flex-1 border border-gray-300 text-gray-800 font-semibold py-2.5 rounded-lg hover:bg-gray-50 transition-colors">${esc(cancelText)}</button>
                ${onConfirm ? `<button type="button" data-modal-confirm class="flex-1 ${confirmCls} font-semibold py-2.5 rounded-lg transition-colors">${esc(confirmText)}</button>` : ''}
            </div>
        </div>`;
    document.body.appendChild(o);
    document.addEventListener('keydown', onEsc);
    o.addEventListener('click', e => { if (e.target === o) closeModal(); });
    $('[data-modal-cancel]', o).addEventListener('click', closeModal);
    fields.forEach(f => { const el = $(`[data-field="${f.name}"]`, o); if (f.value !== undefined) el.value = f.value; });
    const ok = $('[data-modal-confirm]', o);
    if (ok) ok.addEventListener('click', () => {
        const values = {}; let first = null;
        fields.forEach(f => {
            const el = $(`[data-field="${f.name}"]`, o);
            const v = el.value.trim();
            values[f.name] = v;
            const missing = !!f.required && !v;
            $(`[data-error="${f.name}"]`, o).classList.toggle('hidden', !missing);
            el.setAttribute('aria-invalid', String(missing));
            if (missing && !first) first = el;
        });
        if (first) { first.focus(); return; }
        closeModal();
        onConfirm(values);
    });
    (ok && $('[data-field]', o)) ? $('[data-field]', o).focus() : (ok || $('[data-modal-cancel]', o)).focus();
}

/* ---------- 3. Data & panel tiap halaman ---------- */
const slug = s => s.toLowerCase().replace(/\s+/g, '-');
/* Satu sumber data untuk eskalasi keselamatan (dipakai Kelola Pengguna & Dashboard) */
const SAFETY = { caseId: 'KD-014', handler: 'Raka', time: '10.12' };
const safetyActive = u => !!u.safety && !u.safetyDone;
const act = label => `<td class="px-6 py-4 text-right whitespace-nowrap"><a href="#" data-select class="inline-block whitespace-nowrap font-semibold text-gray-900 hover:underline">${label}</a></td>`;

/* ===== VERIFIKASI BUDDY ===== */
const LBL = ['Identitas dan usia sesuai', 'Dokumen pendukung terbaca', 'Batas peran buddy dipahami', 'Izin orang tua valid'];
const mk = (...v) => v.map((x, i) => Array.isArray(x) ? { t: LBL[i], s: 'fail', fail: x[1] } : { t: LBL[i], s: x });
const DOCS = ['Identitas (KTP)', 'Profil buddy', 'Sertifikat pelatihan'];
const V = (id, nama, usia, masuk, time, layanan, ktp, kontak, izinPanel, identTxt, docsTxt, docN, izinTxt, status, checks, extra = {}) =>
    ({ id, nama, usia, masuk, time, layanan, ktp, kontak, izinPanel, identTxt, docsTxt, docN, izinTxt, status, checks, catatan: '', keputusan: '', ...extra });
const NO = 'Tidak diwajibkan (Usia 18+)';

const verifikasi = ctx => ({
    initialId: 'BD-028',
    defaults: () => ({
        items: [
            V('BD-028','Farah',22,'18 Okt · 08.40','2026-10-18T08:40','Story / Chat','KTP •••• 4821','fa•••@email.com',NO,'Identitas cocok','3/3 tersedia',3,'Izin: tidak wajib','Menunggu',mk('ok','ok','ok')),
            V('BD-029','Adit',17,'18 Okt · 08.55','2026-10-18T08:55','Chat','KTP •••• 3317','ad•••@email.com','Wajib (usia 17) · belum ada','Identitas cocok','2/3 tersedia',2,'Izin: belum ada','Menunggu',mk('ok',['f','Dokumen pendukung belum lengkap (2/3)'],'ok',['f','Izin orang tua belum ada'])),
            V('BD-030','Laras',21,'18 Okt · 09.10','2026-10-18T09:10','Story','KTP •••• 5092','la•••@email.com',NO,'Perlu foto ulang','2/3 terbaca',2,'Izin: tidak wajib','Menunggu',mk('ok',['f','Foto dokumen tidak terbaca (2/3)'],'ok')),
            V('BD-031','Reza',24,'18 Okt · 09.25','2026-10-18T09:25','Chat','KTP •••• 7714','re•••@email.com',NO,'Belum diperiksa','3/3 tersedia',3,'Izin: tidak wajib','Menunggu',mk('pending','pending','pending')),
            V('BD-025','Maya',23,'17 Okt · 15.10','2026-10-17T15:10','Story','KTP •••• 2208','ma•••@email.com',NO,'Foto buram','2/3 tersedia',2,'Izin: tidak wajib','Perbaikan',mk('ok',['f','Foto dokumen buram'],'ok'),{catatan:'Foto KTP buram, mohon unggah ulang.',keputusan:'Perbaikan diminta oleh Rani Putri · 17 Okt · 15.30'}),
            V('BD-024','Tio',20,'17 Okt · 13.45','2026-10-17T13:45','Chat','KTP •••• 6140','ti•••@email.com',NO,'Perlu foto ulang','2/3 terbaca',2,'Izin: tidak wajib','Perbaikan',mk('ok',['f','Foto dokumen tidak terbaca (2/3)'],'ok'),{catatan:'Foto dokumen pelatihan tidak terbaca.',keputusan:'Perbaikan diminta oleh Rani Putri · 17 Okt · 14.00'}),
            V('BD-026','Dewi',24,'17 Okt · 17.30','2026-10-17T17:30','Story / Chat','KTP •••• 9033','de•••@email.com',NO,'Identitas cocok','2/3 tersedia',2,'Izin: tidak wajib','Perbaikan',mk('ok',['f','Dokumen pendukung belum lengkap (2/3)'],'ok'),{catatan:'Sertifikat pelatihan belum diunggah.',keputusan:'Perbaikan diminta oleh Rani Putri · 17 Okt · 17.45'}),
            V('BD-023','Nina',25,'17 Okt · 11.20','2026-10-17T11:20','Story / Chat','KTP •••• 1187','ni•••@email.com',NO,'Identitas cocok','3/3 tersedia',3,'Izin: tidak wajib','Disetujui',mk('ok','ok','ok'),{keputusan:'Disetujui oleh Rani Putri · 17 Okt · 11.45'}),
            V('BD-022','Bayu',24,'17 Okt · 10.05','2026-10-17T10:05','Chat','KTP •••• 4472','ba•••@email.com',NO,'Identitas cocok','3/3 tersedia',3,'Izin: tidak wajib','Disetujui',mk('ok','ok','ok'),{keputusan:'Disetujui oleh Rani Putri · 17 Okt · 10.30'}),
            V('BD-021','Salsa',19,'16 Okt · 16.30','2026-10-16T16:30','Story','KTP •••• 3950','sa•••@email.com',NO,'Identitas cocok','3/3 tersedia',3,'Izin: tidak wajib','Disetujui',mk('ok','ok','ok'),{keputusan:'Disetujui oleh Rani Putri · 16 Okt · 16.55'}),
            V('BD-020','Joko',31,'16 Okt · 14.00','2026-10-16T14:00','Chat','KTP •••• 8821','jo•••@email.com',NO,'Usia di luar batas','3/3 tersedia',3,'Izin: tidak wajib','Ditolak',mk(['f','Usia di luar batas 17–30 tahun'],'ok','ok'),{catatan:'Usia di luar rentang 17–30 tahun.',keputusan:'Ditolak oleh Rani Putri · 16 Okt · 14.20'}),
            V('BD-019','Rizal',16,'16 Okt · 09.15','2026-10-16T09:15','Story','KTP •••• 0764','ri•••@email.com','Wajib · belum ada','Usia di bawah batas','3/3 tersedia',3,'Izin: belum ada','Ditolak',mk(['f','Usia di bawah batas 17–30 tahun'],'ok','ok'),{catatan:'Usia di bawah batas minimum 17 tahun.',keputusan:'Ditolak oleh Rani Putri · 16 Okt · 09.40'}),
        ]
    }),
    rowAttrs: it => ({ tags: it.status.toLowerCase(), time: it.time }),
    cells: it => `
        <td class="px-6 py-4">${two(`${esc(it.nama)} · ${it.id}`, it.masuk)}</td>
        <td class="px-4 py-4">${two(it.usia + ' tahun', esc(it.identTxt), 'text-gray-900')}</td>
        <td class="px-4 py-4">${two(esc(it.docsTxt), esc(it.izinTxt), 'text-gray-900')}</td>
        <td class="px-4 py-4 text-gray-900">${esc(it.status)}</td>${act('Tinjau →')}`,
    afterRender() {
        const names = { menunggu: 'Menunggu', perbaikan: 'Perbaikan', disetujui: 'Disetujui', ditolak: 'Ditolak' };
        document.querySelectorAll('[data-chip-group] button[data-filter]').forEach(c => {
            const n = names[c.dataset.filter];
            if (n) c.textContent = `${n} · ${ctx.state.items.filter(i => i.status === n).length}`;
        });
    },
    panel(it) {
        const hasFail = it.checks.some(c => c.s === 'fail');
        const allOk = it.checks.every(c => c.s === 'ok');
        const box = allOk ? 'bg-[#E6F4EA] border-[#b2dfcc]' : hasFail ? 'bg-[#FEF2F2] border-[#FECACA]' : 'bg-gray-50 border-gray-200';
        const open = it.status === 'Menunggu';
        const li = (c, i) => {
            const mark = c.s === 'ok' ? '✓' : c.s === 'fail' ? '✕' : '○';
            const col  = c.s === 'ok' ? 'text-[#166534]' : c.s === 'fail' ? 'text-[#991B1B]' : 'text-gray-400';
            const inner = `<span class="${col} w-4 text-center font-bold" aria-hidden="true">${mark}</span><span>${esc(c.s === 'fail' && c.fail ? c.fail : c.t)}</span>`;
            return (open && c.s !== 'fail')
                ? `<li><button type="button" data-act="toggle-check" data-i="${i}" role="checkbox" aria-checked="${c.s === 'ok'}" class="flex items-center gap-2 w-full text-left rounded py-0.5 hover:bg-black/5">${inner}</button></li>`
                : `<li class="flex items-center gap-2 py-0.5">${inner}</li>`;
        };
        const failText = (it.checks.find(c => c.s === 'fail') || {}).fail;
        const blocker = hasFail ? `Belum bisa disetujui: ${failText}.` : (allOk ? '' : 'Selesaikan pemeriksaan dulu: klik tiap butir untuk menandai.');
        const tone = { Menunggu: ['Menunggu keputusan', 'indigo'], Perbaikan: ['Perlu perbaikan', 'amber'], Disetujui: ['Disetujui', 'green'], Ditolak: ['Ditolak', 'pink'] }[it.status];
        let actions = '';
        if (open) actions = `
            <div class="space-y-3">
                ${btn('primary', 'approve', 'Setujui buddy', { disabled: !allOk, py: 'py-3', full: true })}
                ${blocker ? `<p class="text-xs text-gray-500">${esc(blocker)}</p>` : ''}
                <div class="flex flex-wrap gap-3">${btn('ghost', 'fix', 'Minta perbaikan', { py: 'py-3' })}${btn('danger', 'reject', 'Tolak', { py: 'py-3' })}</div>
            </div>`;
        else if (it.status === 'Perbaikan') actions = note('Menunggu buddy', esc(it.catatan || 'Menunggu dokumen diperbaiki.')) + btn('primary', 'requeue', 'Tandai sudah diperbaiki', { py: 'py-3', full: true });
        else actions = note(it.status === 'Disetujui' ? 'Keputusan' : 'Keputusan', esc(it.keputusan) + (it.catatan ? `<br>Alasan: ${esc(it.catatan)}` : ''), it.status === 'Disetujui' ? 'green' : 'pink');
        return `
            <div class="flex items-center gap-3 mb-4"><h3 class="text-xl font-bold">${esc(it.nama)}</h3><span class="text-sm text-gray-500">${it.id}</span></div>
            ${badge(tone[0], tone[1])}
            <div class="space-y-4 text-sm mb-6 border-b border-gray-100 pb-6">
                ${info('Layanan', esc(it.layanan))}${info('Usia', it.usia + ' tahun')}${info('Identitas', esc(it.ktp))}
                ${info('Kontak', esc(it.kontak), 'w-24', 'font-medium text-gray-500')}${info('Izin orang tua', esc(it.izinPanel))}
            </div>
            <div class="mb-6">
                <p class="text-gray-500 text-sm mb-2">Pendukung</p>
                <p class="text-sm font-medium mb-3">Identitas, profil &amp; pelatihan</p>
                <button type="button" data-act="docs" class="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">Buka dokumen <i data-lucide="external-link" class="w-4 h-4"></i></button>
            </div>
            <div class="${box} border rounded-xl p-4 mb-6">
                <h4 class="font-bold text-gray-900 mb-3">Hasil Pemeriksaan</h4>
                <ul class="space-y-1 text-sm text-gray-800">${it.checks.map(li).join('')}</ul>
            </div>${actions}`;
    },
    actions: {
        'toggle-check'(it, b) {
            const i = +b.dataset.i;
            it.checks[i].s = it.checks[i].s === 'ok' ? 'pending' : 'ok';
            ctx.save(); ctx.renderPanel();
        },
        docs(it) {
            const list = DOCS.map((d, i) => `<li class="flex justify-between text-sm py-2 border-b border-gray-100"><span>${d}</span><span class="${i < it.docN ? 'text-[#166534]' : 'text-[#991B1B]'} font-medium">${i < it.docN ? 'Tersedia' : 'Belum ada'}</span></li>`).join('');
            openModal({ title: `Dokumen ${it.nama} (${it.id})`, body: `<ul class="mt-3">${list}</ul><p class="text-xs text-gray-400 mt-3">Pratinjau dokumen hanya contoh (data demo).</p>`, cancelText: 'Tutup' });
        },
        approve(it) {
            openModal({ title: `Setujui ${it.nama}?`, message: `${it.nama} (${it.id}) akan bisa menerima sesi sebagai buddy.`, confirmText: 'Setujui buddy',
                onConfirm: () => { ctx.setStatus(it, 'Disetujui', { keputusan: `Disetujui oleh Rani Putri · ${now()}`, catatan: '' }); toast(`${it.nama} (${it.id}) disetujui sebagai buddy.`); } });
        },
        fix(it) {
            openModal({ title: `Minta perbaikan dari ${it.nama}`, fields: [{ name: 'catatan', type: 'textarea', label: 'Catatan perbaikan', required: true, placeholder: 'Contoh: foto KTP buram, mohon unggah ulang.' }], confirmText: 'Kirim permintaan',
                onConfirm: v => { ctx.setStatus(it, 'Perbaikan', { catatan: v.catatan, keputusan: `Perbaikan diminta oleh Rani Putri · ${now()}` }); toast(`Permintaan perbaikan dikirim ke ${it.nama}.`); } });
        },
        reject(it) {
            openModal({ title: `Tolak ${it.nama}?`, tone: 'danger', fields: [{ name: 'catatan', type: 'textarea', label: 'Alasan penolakan', required: true, placeholder: 'Jelaskan alasan penolakan.' }], confirmText: 'Tolak buddy',
                onConfirm: v => { ctx.setStatus(it, 'Ditolak', { catatan: v.catatan, keputusan: `Ditolak oleh Rani Putri · ${now()}` }); toast(`${it.nama} (${it.id}) ditolak.`); } });
        },
        requeue(it) {
            it.checks = it.checks.map((c, i) => c.s === 'fail' ? { t: LBL[i], s: 'pending' } : c);
            ctx.setStatus(it, 'Menunggu', { catatan: '', keputusan: '' });
            toast(`${it.nama} dikembalikan ke antrean Menunggu.`);
        }
    }
});

/* ===== LAPORAN KASUS ===== */
const L = (id, jenis, kind, konten, prio, masuk, time, pj, moderator, status, gabung, panduan, statusKonten, draft, hasil = null) =>
    ({ id, jenis, kind, konten, prio, masuk, time, pj, moderator, status, gabung, panduan, statusKonten, draft, hasil });
const D0 = { konten: 'pertahankan', akun: 'tanpa', alasan: '' };
const laporan = ctx => {
    const KONTEN = it => ({ hapus: `Hapus ${it.kind}`, pertahankan: `Pertahankan ${it.kind}` });
    const AKUN = { tanpa: 'Tanpa tindakan', peringatan: 'Kirim peringatan', batasi: 'Batasi akun' };
    const select = (id, label, key, opts, val, hint) => `
        <div class="border border-gray-300 rounded-lg p-3">
            <label for="${id}" class="block text-xs text-gray-500 mb-1">${label}</label>
            <div class="relative"><select id="${id}" data-draft="${key}" class="w-full appearance-none bg-transparent font-medium text-sm pr-6 cursor-pointer focus:outline-none">
                ${Object.entries(opts).map(([v, l]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
                <span class="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-gray-500 text-xs" aria-hidden="true">▾</span></div>
            <p class="text-xs text-gray-400 mt-1">${hint}</p>
        </div>`;
    function submit(it) {
        const d = it.draft;
        const err = $('[data-draft-error]', ctx.panelEl), ta = $('[data-draft="alasan"]', ctx.panelEl);
        if (!d.alasan.trim()) { err.classList.remove('hidden'); ta.setAttribute('aria-invalid', 'true'); ta.focus(); return; }
        openModal({ title: `Simpan keputusan ${it.id}?`, message: `Konten: ${KONTEN(it)[d.konten]}. Akun: ${AKUN[d.akun]}. Keputusan akan dicatat dan laporan ditandai selesai.`, confirmText: 'Simpan keputusan',
            onConfirm: () => {
                ctx.update(it, { status: 'Selesai', pj: it.pj || 'Rani', moderator: it.moderator || 'Rani Putri',
                    statusKonten: d.konten === 'hapus' ? 'Dihapus' : 'Dipertahankan',
                    hasil: { konten: KONTEN(it)[d.konten], akun: AKUN[d.akun], alasan: d.alasan.trim(), oleh: 'Rani Putri', waktu: now() } });
                toast(`Keputusan ${it.id} disimpan.`);
            } });
    }
    return {
        initialId: 'LP-083',
        defaults: () => ({ items: [
            L('LP-083','Perundungan','komentar','Komentar KM-602','Tinggi','18 Okt · 09.48','2026-10-18T09:48','Dina','Dina Pramesti','Investigasi','2 laporan digabung','Saling menghargai','Masih tampil; Menunggu keputusan',{ konten:'hapus', akun:'peringatan', alasan:'Komentar menyerang anggota lain dan melanggar aturan saling menghargai.' }),
            L('LP-082','Spam','posting','Posting PS-211','Normal','18 Okt · 09.20','2026-10-18T09:20','','','Baru','1 laporan','Tidak spam atau promosi','Masih tampil; Menunggu keputusan',{ ...D0 }),
            L('LP-081','Keselamatan','posting','Posting PS-209','Tinggi','18 Okt · 08.58','2026-10-18T08:58','Raka · KD-013','Raka · KD-013','Dialihkan','1 laporan','Keselamatan pengguna','Disembunyikan sementara; dialihkan ke penanganan keselamatan',{ ...D0 }),
            L('LP-080','Data pribadi','komentar','Komentar KM-598','Tinggi','18 Okt · 08.32','2026-10-18T08:32','Dina','Dina Pramesti','Investigasi','1 laporan','Privasi dan data pribadi','Masih tampil; Menunggu keputusan',{ ...D0 }),
            L('LP-079','Pelecehan verbal','komentar','Komentar KM-571','Tinggi','17 Okt · 16.20','2026-10-17T16:20','Raka · KD-013','Raka · KD-013','Selesai','1 laporan','Saling menghargai','Dihapus',{ ...D0 },{ konten:'Hapus komentar', akun:'Batasi akun', alasan:'Komentar berisi pelecehan verbal terhadap pengguna lain.', oleh:'Raka · KD-013', waktu:'17 Okt · 17.05' }),
            L('LP-078','Spam','posting','Posting PS-198','Normal','17 Okt · 14.05','2026-10-17T14:05','Dina','Dina Pramesti','Selesai','1 laporan','Tidak spam atau promosi','Dihapus',{ ...D0 },{ konten:'Hapus posting', akun:'Kirim peringatan', alasan:'Posting promosi berulang.', oleh:'Dina Pramesti', waktu:'17 Okt · 14.30' }),
            L('LP-077','Konten tidak pantas','posting','Posting PS-190','Normal','17 Okt · 10.30','2026-10-17T10:30','Raka · KD-013','Raka · KD-013','Selesai','1 laporan','Konten sesuai usia','Dipertahankan',{ ...D0 },{ konten:'Pertahankan posting', akun:'Tanpa tindakan', alasan:'Setelah ditinjau, konten tidak melanggar panduan komunitas.', oleh:'Raka · KD-013', waktu:'17 Okt · 11.00' }),
        ] }),
        rowAttrs: it => ({ tags: [it.status === 'Selesai' ? 'selesai' : 'terbuka', it.prio === 'Tinggi' && it.status !== 'Selesai' ? 'prioritas' : '', it.pj ? 'ditugaskan' : ''].join(' ').replace(/\s+/g, ' ').trim(), time: it.time }),
        cells: it => `
            <td class="px-6 py-4">${two(`${esc(it.id)} · ${esc(it.jenis)}`, esc(it.konten))}</td>
            <td class="px-4 py-4">${two(it.prio, it.masuk, 'text-gray-900')}</td>
            <td class="px-4 py-4 text-gray-900">${esc(it.pj || 'Belum ditugaskan')}</td>
            <td class="px-4 py-4 text-gray-900">${esc(it.status)}</td>${act('Tinjau →')}`,
        panel(it) {
            const tone = it.status === 'Selesai' ? 'green' : it.prio === 'Tinggi' ? 'pink' : 'indigo';
            const head = it.status === 'Investigasi' ? 'Investigasi' : 'Laporan';
            let body = '';
            if (it.status === 'Selesai') {
                const h = it.hasil;
                body = note('Keputusan', `Konten: ${esc(h.konten)}<br>Akun: ${esc(h.akun)}<br>Alasan: ${esc(h.alasan)}<br><span class="text-gray-500">Oleh ${esc(h.oleh)} · ${esc(h.waktu)}</span>`, 'green');
            } else if (it.status === 'Dialihkan') {
                body = note('Dialihkan', `Laporan keselamatan ditangani oleh ${esc(it.pj)}. Keputusan konten menunggu hasil penanganan.`, 'pink')
                     + btn('primary', 'handled', 'Tandai penanganan selesai', { py: 'py-3', full: true });
            } else {
                const d = it.draft;
                body = `
                <div class="space-y-4">
                    ${select('f-konten', 'Tindakan konten', 'konten', KONTEN(it), d.konten, 'Pilihan: pertahankan atau hapus konten.')}
                    ${select('f-akun', 'Tindakan akun', 'akun', AKUN, d.akun, 'Pilihan: tanpa tindakan, peringatan, atau pembatasan akun.')}
                    <div>
                        <label for="f-alasan" class="block text-xs text-gray-500 mb-1">Alasan keputusan <span class="text-red-500">*</span></label>
                        <textarea id="f-alasan" data-draft="alasan" rows="3" placeholder="Jelaskan dasar keputusan." class="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">${esc(d.alasan)}</textarea>
                        <p data-draft-error class="text-xs text-red-600 mt-1 hidden">Alasan keputusan wajib diisi.</p>
                    </div>
                </div>
                <div class="mt-6 space-y-3">
                    ${btn('primary', 'save', 'Simpan keputusan', { py: 'py-3', full: true })}
                    <div class="flex flex-wrap gap-3">${btn('ghost', 'keep', 'Pertahankan konten')}${btn('danger', 'restrict', 'Batasi akun')}</div>
                </div>`;
            }
            return `
                <div class="mb-4"><h3 class="text-xl font-bold">${head} ${it.id}</h3><p class="text-sm text-gray-500 mt-1">${esc(it.jenis)} · ${esc(it.gabung)}</p></div>
                <div class="flex gap-2 mb-6">${badge(`${it.status} · ${it.prio}`, tone, 'mb-0')}</div>
                <div class="space-y-4 text-sm mb-6 border-b border-gray-100 pb-6">
                    ${info('Panduan komunitas', esc(it.panduan), 'w-32')}${info('Status konten', esc(it.statusKonten), 'w-32', 'font-medium text-gray-700')}${info('Moderator', esc(it.moderator || 'Belum ditugaskan'), 'w-32')}
                </div>${body}`;
        },
        actions: {
            save: submit,
            handled(it) {
                openModal({ title: `Tandai penanganan ${it.id} selesai?`,
                    message: `Laporan keselamatan ini ditangani oleh ${it.pj}. Setelah ditandai selesai, laporan tidak lagi dihitung sebagai kasus aktif.`,
                    fields: [{ name: 'catatan', type: 'textarea', label: 'Catatan penanganan', required: true, placeholder: 'Contoh: pengguna sudah dihubungi dan mendapat dukungan yang sesuai.' }],
                    confirmText: 'Tandai selesai',
                    onConfirm: v => {
                        ctx.update(it, { status: 'Selesai', statusKonten: 'Disembunyikan; penanganan keselamatan selesai',
                            hasil: { konten: 'Ditangani lewat jalur keselamatan', akun: 'Tanpa tindakan (pengguna tetap didukung)', alasan: v.catatan, oleh: 'Rani Putri', waktu: now() } });
                        toast(`Penanganan ${it.id} ditandai selesai.`);
                    } });
            },
            keep(it)     { it.draft.konten = 'pertahankan'; it.draft.akun = 'tanpa'; ctx.save(); ctx.renderPanel(); submit(it); },
            restrict(it) { it.draft.akun = 'batasi'; ctx.save(); ctx.renderPanel(); submit(it); }
        }
    };
};

/* ===== KELOLA PENGGUNA ===== */
const K = (id, nama, peran, usia, persetujuan, status, kontak, izin, kebijakan, time, extra = {}) =>
    ({ id, nama, peran, usia, persetujuan, status, kontak, izin, kebijakan, time, lastAction: '', safety: null, ...extra });
const kelola = ctx => ({
    initialId: 'U-1042',
    defaults: () => ({ items: [
        K('U-1042','Alya','Pengguna',22,'18+ · Disetujui','Aktif','al•••@email.com',NO,'Disetujui 2 Okt 2026','2026-10-02',{ safety: true }),
        K('U-1036','Nara','Buddy',23,'18+ · Terverifikasi','Aktif','na•••@email.com',NO,'Disetujui 20 Sep 2026','2026-09-20'),
        K('U-1051','Fikri','Pengguna',17,'Izin orang tua belum valid','Menunggu izin','fi•••@email.com','Belum valid · menunggu verifikasi','Menunggu persetujuan','2026-10-17'),
        K('U-1027','Reno','Pengguna',22,'18+ · Disetujui','Aktif','re•••@email.com',NO,'Disetujui 30 Agu 2026','2026-08-30'),
        K('U-1033','Sinta','Pengguna',19,'18+ · Disetujui','Aktif','si•••@email.com',NO,'Disetujui 5 Sep 2026','2026-09-05'),
        K('U-1038','Dimas','Buddy',25,'18+ · Terverifikasi','Aktif','di•••@email.com',NO,'Disetujui 12 Sep 2026','2026-09-12'),
        K('U-1040','Ella','Buddy',24,'18+ · Terverifikasi','Aktif','el•••@email.com',NO,'Disetujui 25 Sep 2026','2026-09-25'),
        K('U-1048','Bima','Pengguna',20,'18+ · Disetujui','Aktif','bi•••@email.com',NO,'Disetujui 10 Okt 2026','2026-10-10'),
        K('U-1055','Citra','Pengguna',17,'Izin orang tua · Valid','Aktif','ci•••@email.com','Valid · diverifikasi 14 Okt 2026','Disetujui 14 Okt 2026','2026-10-14'),
        K('U-1019','Gita','Pengguna',24,'18+ · Disetujui','Dibatasi','gi•••@email.com',NO,'Disetujui 15 Agu 2026','2026-08-15'),
    ] }),
    rowAttrs: it => ({ peran: it.peran.toLowerCase(), status: slug(it.status), usia: it.usia < 18 ? 'remaja' : 'dewasa', time: it.time }),
    cells: it => `
        <td class="px-6 py-4"><p class="font-semibold text-gray-900">${esc(it.nama)} <span class="text-gray-500 text-xs font-normal">· ${it.id}</span></p></td>
        <td class="px-4 py-4">${two(it.peran, it.usia + ' tahun', 'text-gray-900')}</td>
        <td class="px-4 py-4"><p class="text-gray-900">${esc(it.persetujuan)}</p></td>
        <td class="px-4 py-4 text-gray-900">${esc(it.status)}</td>${act('Lihat →')}`,
    panel(it) {
        const tone = { 'Aktif': ['Akun aktif', 'indigo'], 'Menunggu izin': ['Menunggu izin orang tua', 'amber'], 'Dibatasi': ['Akun dibatasi', 'pink'] }[it.status];
        const safety = !it.safety ? '' : safetyActive(it) ? `
            <div class="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-5 mb-6">
                <h4 class="font-bold text-gray-900 mb-2">Kasus keselamatan tersembunyi</h4>
                <p class="text-sm text-gray-700 leading-relaxed">Pengguna memerlukan bantuan. Jangan membatasi akun hanya karena pengguna memerlukan dukungan. Kasus ${SAFETY.caseId} ditangani oleh ${SAFETY.handler}.</p>
                <div class="mt-4">${btn('primary', 'safety-done', 'Konfirmasi rujukan', { full: true })}</div>
            </div>` : `
            <div class="bg-[#E6F4EA] border border-[#b2dfcc] rounded-xl p-5 mb-6">
                <h4 class="font-bold text-gray-900 mb-2">Rujukan profesional dikonfirmasi</h4>
                <p class="text-sm text-gray-700 leading-relaxed">Kasus ${SAFETY.caseId} selesai ditangani oleh ${SAFETY.handler}.<br>Catatan: ${esc(it.safetyDone.catatan)}<br><span class="text-gray-500">${esc(it.safetyDone.waktu)}</span></p>
            </div>`;
        return `
            <div class="flex items-center gap-3 mb-4"><h3 class="text-xl font-bold">${esc(it.nama)}</h3><span class="text-sm text-gray-500">${it.id}</span></div>
            ${badge(tone[0], tone[1])}
            <div class="space-y-4 text-sm mb-6">
                ${info('Peran', it.peran)}${info('Usia', it.usia + ' tahun')}${info('Kontak', esc(it.kontak), 'w-24', 'font-medium text-gray-500')}
                ${info('Izin orang tua', esc(it.izin))}${info('Kebijakan', esc(it.kebijakan))}
                ${it.lastAction ? info('Tindakan terakhir', esc(it.lastAction)) : ''}
            </div>${safety}
            <div class="space-y-3">
                ${it.safety ? `<a href="laporan-kasus.html" class="w-full flex items-center justify-center gap-2 border border-gray-300 text-gray-800 font-medium py-2.5 rounded-lg hover:bg-gray-50 transition-colors">Lihat Kasus <i data-lucide="external-link" class="w-4 h-4 text-gray-500"></i></a>` : ''}
                <div class="flex flex-wrap gap-3">${btn('ghost', 'cancel', 'Batal')}${btn('primary', 'review', 'Tinjau Tindakan')}</div>
            </div>`;
    },
    actions: {
        cancel() { ctx.deselect(); },
        'safety-done'(it) {
            openModal({ title: 'Konfirmasi rujukan profesional?',
                message: `Pastikan rujukan profesional untuk ${it.nama} (${it.id}) sudah dikonfirmasi. Kasus ${SAFETY.caseId} akan ditandai selesai.`,
                fields: [{ name: 'catatan', type: 'textarea', label: 'Catatan konfirmasi', required: true, placeholder: 'Contoh: rujukan ke psikolog klinis sudah dikonfirmasi oleh pengguna.' }],
                confirmText: 'Konfirmasi rujukan',
                onConfirm: v => {
                    const t = now();
                    ctx.update(it, { safetyDone: { catatan: v.catatan, waktu: `Dikonfirmasi oleh Rani Putri · ${t}` }, lastAction: `Rujukan profesional dikonfirmasi · ${t}` });
                    toast(`Kasus ${SAFETY.caseId} ditandai selesai: rujukan profesional dikonfirmasi.`);
                } });
        },
        review(it) {
            let opts;
            if (it.status === 'Dibatasi') opts = [{ value: 'aktifkan', label: 'Aktifkan kembali akun' }];
            else {
                opts = [it.status === 'Menunggu izin' ? { value: 'pengingat', label: 'Kirim pengingat izin orang tua' } : { value: 'peringatan', label: 'Kirim peringatan' },
                        { value: 'batasi', label: safetyActive(it) ? 'Batasi akun (tidak tersedia: ada kasus keselamatan)' : 'Batasi akun', disabled: safetyActive(it) }];
            }
            openModal({ title: `Tinjau tindakan untuk ${it.nama}`, message: safetyActive(it) ? 'Pengguna ini memiliki kasus keselamatan aktif. Pembatasan akun dinonaktifkan agar pengguna tidak kehilangan dukungan.' : `${it.nama} (${it.id}) · status saat ini: ${it.status}.`,
                fields: [{ name: 'aksi', type: 'select', label: 'Tindakan akun', options: opts }, { name: 'alasan', type: 'textarea', label: 'Alasan tindakan', required: true, placeholder: 'Catat dasar tindakan untuk riwayat.' }],
                confirmText: 'Terapkan tindakan',
                onConfirm: v => {
                    const t = now();
                    const map = {
                        peringatan: [{ lastAction: `Peringatan dikirim · ${t}` }, `Peringatan dikirim ke ${it.nama}.`],
                        pengingat:  [{ lastAction: `Pengingat izin orang tua dikirim · ${t}` }, `Pengingat izin orang tua dikirim untuk ${it.nama}.`],
                        batasi:     [{ status: 'Dibatasi', lastAction: `Akun dibatasi · ${t}` }, `Akun ${it.nama} dibatasi.`],
                        aktifkan:   [{ status: 'Aktif', lastAction: `Akun diaktifkan kembali · ${t}` }, `Akun ${it.nama} diaktifkan kembali.`]
                    }[v.aksi];
                    ctx.update(it, map[0]);
                    toast(map[1]);
                } });
        }
    }
});

/* ===== PEMESANAN ===== */
const P = (id, layanan, durasi, pengguna, penggunaId, buddy, buddyId, tgl, time, jam, total, metode, trx, bayarStatus, statusSesi, diterima, extra = {}) =>
    ({ id, layanan, durasi, pengguna, penggunaId, buddy, buddyId, tgl, time, jam, total, metode, trx, bayarStatus, statusSesi, diterima, refundNote: '', info: '', buktiDiminta: '', ...extra });
const pemesanan = ctx => ({
    initialId: 'BK-2420',
    defaults: () => ({ items: [
        P('BK-2418','Chat','30 menit','Alya','U-1042','Nara','U-1036','2026-10-18','2026-10-18T11:00','18 Okt 2026 · 11.00–11.30 WIB',15000,'E-wallet','TRX-8818','Lunas','Terjadwal','Diterima 10.32'),
        P('BK-2419','Chat','1 jam','Rani','U-1044','Nara','U-1036','2026-10-18','2026-10-18T13:00','18 Okt 2026 · 13.00–14.00 WIB',25000,'Transfer bank','TRX-8819','Lunas','Terjadwal','Diterima 09.55'),
        P('BK-2420','Study','1 jam','Bima','U-1048','Dimas','U-1038','2026-10-18','2026-10-18T14:00','18 Okt 2026 · 14.00–15.00 WIB',20000,'QRIS','TRX-8820','Review refund','Dibatalkan · 10.02 WIB','Diterima 09.41',{ refundNote: 'Sesi dibatalkan oleh buddy sebelum dimulai. Pengguna meminta pengembalian dana penuh.' }),
        P('BK-2421','Study','2 jam','Sinta','U-1033','Dimas','U-1038','2026-10-18','2026-10-18T16:00','18 Okt 2026 · 16.00–18.00 WIB',35000,'QRIS','TRX-8821','Lunas','Terjadwal','Diterima 10.10'),
        P('BK-2417','Chat','1 jam','Reno','U-1027','Nara','U-1036','2026-10-17','2026-10-17T15:00','17 Okt 2026 · 15.00–16.00 WIB',25000,'E-wallet','TRX-8817','Lunas','Selesai','Diterima 14.20'),
        P('BK-2416','Study','1 jam','Sinta','U-1033','Dimas','U-1038','2026-10-17','2026-10-17T10:00','17 Okt 2026 · 10.00–11.00 WIB',20000,'Transfer bank','TRX-8816','Lunas','Selesai','Diterima 09.12'),
        P('BK-2415','Story','1 jam','Bima','U-1048','Nara','U-1036','2026-10-17','2026-10-17T09:00','17 Okt 2026 · 09.00–10.00 WIB',30000,'QRIS','TRX-8815','Refund selesai','Dibatalkan · 08.40 WIB','Diterima 08.12',{ info: 'Dana Rp30.000 dikembalikan via QRIS · 17 Okt · 09.15' }),
        P('BK-2414','Chat','30 menit','Rani','U-1044','Dimas','U-1038','2026-10-17','2026-10-17T08:00','17 Okt 2026 · 08.00–08.30 WIB',15000,'E-wallet','TRX-8814','Menunggu bayar','Menunggu pembayaran','Belum diterima'),
    ] }),
    rowAttrs: it => ({ tanggal: it.tgl, layanan: it.layanan.toLowerCase(), bayar: { 'Lunas':'lunas','Review refund':'refund','Refund selesai':'refund-selesai','Refund ditolak':'refund-ditolak','Menunggu bayar':'menunggu' }[it.bayarStatus],
                        metode: { 'E-wallet':'ewallet','Transfer bank':'transfer','QRIS':'qris' }[it.metode], time: it.time }),
    cells: it => `
        <td class="px-6 py-4">${two(it.id, `${it.layanan} · ${it.durasi}`)}</td>
        <td class="px-4 py-4">${two(`${esc(it.pengguna)} / ${esc(it.buddy)}`, it.jam.split(' · ')[0].replace(' 2026', '') + ' · ' + it.jam.split(' · ')[1].split('–')[0], 'text-gray-900')}</td>
        <td class="px-4 py-4">${two(rp(it.total), it.metode, 'text-gray-900')}</td>
        <td class="px-4 py-4 text-gray-900">${esc(it.bayarStatus)}</td>${act('Detail →')}`,
    panel(it) {
        const tone = { 'Lunas': ['Lunas', 'green'], 'Review refund': ['Review Refund', 'pink'], 'Refund selesai': ['Refund selesai', 'indigo'], 'Refund ditolak': ['Refund ditolak', 'pink'], 'Menunggu bayar': ['Menunggu pembayaran', 'amber'] }[it.bayarStatus];
        const bukti = it.bayarStatus === 'Menunggu bayar' ? '' : `<button type="button" data-act="proof" class="w-full flex items-center justify-center gap-2 border border-gray-300 text-gray-800 font-medium py-2.5 rounded-lg hover:bg-gray-50 transition-colors mb-6">Lihat Bukti Pembayaran <i data-lucide="external-link" class="w-4 h-4 text-gray-500"></i></button>`;
        let bottom = '';
        if (it.bayarStatus === 'Review refund') bottom = `
            <div class="mb-4"><h4 class="font-semibold text-gray-900">Peninjauan refund</h4><p class="text-sm text-gray-600 mt-1">${esc(it.refundNote)}</p></div>
            <div class="border border-gray-200 rounded-lg p-3 mb-6 bg-gray-50"><p class="text-xs text-gray-500 mb-1">Nominal pengembalian</p><p class="text-sm font-medium">${rp(it.total)}</p><p class="text-xs text-gray-400 mt-1">Sesuai total pembayaran; tidak melebihi transaksi asli.</p></div>
            ${it.buktiDiminta ? `<p class="text-xs text-gray-500 mb-3">Bukti tambahan sudah diminta · ${esc(it.buktiDiminta)}</p>` : ''}
            <div class="space-y-3">
                ${btn('primary', 'refund', 'Tinjau &amp; Konfirmasi refund', { py: 'py-3', full: true })}
                <div class="flex flex-wrap gap-3">${btn('ghost', 'more', it.buktiDiminta ? 'Bukti sudah diminta' : 'Minta bukti tambahan', { disabled: !!it.buktiDiminta })}${btn('danger', 'deny', 'Tolak refund')}</div>
            </div>`;
        else if (it.bayarStatus === 'Refund selesai') bottom = note('Refund selesai', esc(it.info), 'green');
        else if (it.bayarStatus === 'Refund ditolak') bottom = note('Refund ditolak', esc(it.info), 'pink');
        else if (it.bayarStatus === 'Menunggu bayar') bottom = note('Menunggu pembayaran', 'Belum ada pembayaran dari pengguna. Tidak ada tindakan yang diperlukan.');
        else bottom = note('Pembayaran lunas', 'Tidak ada tindakan yang diperlukan untuk pemesanan ini.', 'green');
        const bayarTxt = it.bayarStatus === 'Menunggu bayar' ? it.diterima : `${it.diterima} · ${rp(it.total)}`;
        return `
            <div class="mb-4"><h3 class="text-xl font-bold">Detail ${it.id.replace('-', ' – ')}</h3><p class="text-sm text-gray-500 mt-1">${it.layanan} · ${it.durasi} · ${it.jam.split(' · ')[0].replace(/^(\d+) Okt/, '$1 Oktober')}</p></div>
            ${badge(tone[0], tone[1])}
            <div class="space-y-3 text-sm mb-6 border-b border-gray-100 pb-6">
                ${info('Pengguna', `${esc(it.pengguna)} · ${it.penggunaId}`, 'w-28')}${info('Buddy', `${esc(it.buddy)} · ${it.buddyId}`, 'w-28')}
                ${info('Jadwal', esc(it.jam), 'w-28')}${info('Status sesi', esc(it.statusSesi), 'w-28')}${info('Total', rp(it.total), 'w-28')}
                ${info('Metode', `${esc(it.metode)} · ${it.trx}`, 'w-28')}${info('Pembayaran', esc(bayarTxt), 'w-28')}
            </div>${bukti}${bottom}`;
    },
    actions: {
        proof(it) {
            const row = (l, v) => `<div class="flex justify-between text-sm py-2 border-b border-gray-100"><span class="text-gray-500">${l}</span><span class="font-medium">${esc(v)}</span></div>`;
            openModal({ title: `Bukti pembayaran ${it.trx}`, body: `<div class="mt-3">${row('Metode', it.metode)}${row('Nominal', rp(it.total))}${row('Status', it.diterima)}${row('Booking', it.id)}</div><div class="mt-4 h-28 rounded-lg bg-gray-100 border border-dashed border-gray-300 flex items-center justify-center text-xs text-gray-400">Pratinjau bukti (contoh data demo)</div>`, cancelText: 'Tutup' });
        },
        refund(it) {
            openModal({ title: `Konfirmasi refund ${it.id}?`, message: `${rp(it.total)} akan dikembalikan ke ${it.pengguna} melalui ${it.metode} (${it.trx}). Tindakan ini tidak dapat dibatalkan.`, confirmText: 'Konfirmasi refund',
                onConfirm: () => { ctx.update(it, { bayarStatus: 'Refund selesai', info: `Dana ${rp(it.total)} dikembalikan via ${it.metode} · ${now()}` }); toast(`Refund ${it.id} dikonfirmasi: ${rp(it.total)} ke ${it.pengguna}.`); } });
        },
        more(it) {
            openModal({ title: 'Minta bukti tambahan', message: `Pesan akan dikirim ke ${it.pengguna} (${it.penggunaId}).`, fields: [{ name: 'pesan', type: 'textarea', label: 'Pesan ke pengguna', required: true, placeholder: 'Contoh: mohon unggah tangkapan layar pembatalan sesi.' }], confirmText: 'Kirim permintaan',
                onConfirm: () => { ctx.update(it, { buktiDiminta: now() }); toast(`Permintaan bukti tambahan dikirim ke ${it.pengguna}.`); } });
        },
        deny(it) {
            openModal({ title: `Tolak refund ${it.id}?`, tone: 'danger', fields: [{ name: 'alasan', type: 'textarea', label: 'Alasan penolakan', required: true, placeholder: 'Jelaskan alasan agar pengguna memahami.' }], confirmText: 'Tolak refund',
                onConfirm: v => { ctx.update(it, { bayarStatus: 'Refund ditolak', info: `Ditolak · ${now()} · Alasan: ${v.alasan}` }); toast(`Refund ${it.id} ditolak.`); } });
        }
    }
});

const PAGES = { verifikasi, laporan, kelola, pemesanan };

/* ---------- 4. Mesin tabel: filter, pilih baris, panel ---------- */
function initTablePage(name) {
    const tbody = $('main table tbody');
    const panelEl = $('#detail-panel');
    if (!tbody || !panelEl) return;

    tbody.closest('table').classList.add('tc-data-table');
    const ctx = { panelEl, toast };
    const cfg = PAGES[name](ctx);
    const KEY = STORE + name;

    let state = null;
    try { state = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
    if (!state || !state.items) state = cfg.defaults();
    ctx.state = state;
    ctx.save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* abaikan */ } };

    let selectedId = cfg.initialId, cleared = false;
    let page = 1, chipApi = null;
    const PER = 4;
    const card = tbody.closest('.rounded-2xl');
    const infoEl  = card && [...card.querySelectorAll('p')].find(p => /Halaman/.test(p.textContent));
    const prevBtn = card && [...card.querySelectorAll('button')].find(b => /Sebelumnya/.test(b.textContent));
    const nextBtn = card && [...card.querySelectorAll('button')].find(b => /Berikutnya/.test(b.textContent));
    let view = { sort: null, match: () => true };
    let emptyRow = null;
    const cur = () => state.items.find(i => i.id === selectedId);

    function renderRows() {
        tbody.innerHTML = state.items.map(it => {
            const attrs = Object.entries(cfg.rowAttrs(it)).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
            return `<tr data-row data-id="${esc(it.id)}" ${attrs} tabindex="0" class="border-b border-gray-100 cursor-pointer hover:bg-gray-50">${cfg.cells(it)}</tr>`;
        }).join('');
    }
    function updatePager(pages) {
        if (infoEl) infoEl.textContent = `Halaman ${page} dari ${pages}`;
        [[prevBtn, page <= 1], [nextBtn, page >= pages]].forEach(([b, off]) => {
            if (!b) return;
            b.disabled = off; b.setAttribute('aria-disabled', String(off));
            b.classList.toggle('opacity-50', off); b.classList.toggle('cursor-not-allowed', off);
        });
    }
    function applyView() {
        const rows = [...tbody.querySelectorAll('tr[data-row]')];
        if (view.sort) {
            rows.sort((a, b) => a.dataset.time.localeCompare(b.dataset.time));
            if (view.sort === 'desc') rows.reverse();
            rows.forEach(r => tbody.appendChild(r));
        }
        const matched = rows.filter(r => view.match(r));
        const pages = Math.max(1, Math.ceil(matched.length / PER));
        page = Math.min(Math.max(1, page), pages);
        rows.forEach(r => r.classList.add('hidden'));
        const pageRows = matched.slice((page - 1) * PER, page * PER);
        pageRows.forEach(r => r.classList.remove('hidden'));
        if (emptyRow) { emptyRow.remove(); emptyRow = null; }
        if (!matched.length) {
            const cols = tbody.closest('table').querySelectorAll('thead th').length;
            emptyRow = document.createElement('tr');
            emptyRow.innerHTML = `<td colspan="${cols}" class="px-6 py-10 text-center text-sm text-gray-500">Belum ada data untuk filter ini.</td>`;
            tbody.appendChild(emptyRow);
        }
        updatePager(pages);
        return { matched: matched.map(r => r.dataset.id), pageIds: pageRows.map(r => r.dataset.id) };
    }
    function highlight() {
        tbody.querySelectorAll('tr[data-row]').forEach(r => {
            const on = r.dataset.id === selectedId;
            r.classList.toggle('bg-[#F0FDF4]', on);
            r.classList.toggle('hover:bg-gray-50', !on);
            r.setAttribute('aria-selected', String(on));
        });
    }
    function renderPanel() {
        const it = cur();
        panelEl.innerHTML = `<div class="bg-white border border-gray-200 rounded-2xl p-6">${it ? cfg.panel(it) : '<p class="text-sm text-gray-500 py-10 text-center">Pilih baris pada tabel untuk melihat detail.</p>'}</div>`;
        icons();
    }
    function refresh() {
        renderRows();
        const { matched, pageIds } = applyView();
        if (!cleared && (selectedId === null || !matched.includes(selectedId))) selectedId = pageIds[0] ?? null;
        highlight();
        renderPanel();
        if (cfg.afterRender) cfg.afterRender();
    }
    function goPage(n) {
        page = n; refresh();
        const first = tbody.querySelector('tr[data-row]:not(.hidden)');
        if (first) select(first.dataset.id);
    }
    /* tampilkan baris tertentu (dipakai pencarian, notifikasi, dan link #id) */
    function reveal(id) {
        const it = state.items.find(i => i.id === id);
        if (!it) return false;
        const fake = { dataset: cfg.rowAttrs(it) };
        if (!view.match(fake) && !(chipApi && chipApi.reveal(fake))) return false;
        selectedId = id; cleared = false; page = 1; refresh();
        const ids = [...tbody.querySelectorAll('tr[data-row]')].filter(r => view.match(r)).map(r => r.dataset.id);
        page = Math.floor(ids.indexOf(id) / PER) + 1; refresh();
        return true;
    }
    function select(id) { selectedId = id; cleared = false; highlight(); renderPanel(); }

    Object.assign(ctx, {
        renderPanel,
        deselect() { selectedId = null; cleared = true; highlight(); renderPanel(); },
        update(it, patch) { Object.assign(it, patch); ctx.save(); refresh(); },
        setStatus(it, next, patch = {}) {
            if (state.counts && it.status !== next) {
                state.counts[it.status] = Math.max(0, (state.counts[it.status] || 0) - 1);
                state.counts[next] = (state.counts[next] || 0) + 1;
            }
            ctx.update(it, { status: next, ...patch });
        }
    });

    /* klik baris / tombol aksi tabel */
    tbody.addEventListener('click', e => { const tr = e.target.closest('tr[data-row]'); if (!tr) return; e.preventDefault(); select(tr.dataset.id); });
    tbody.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-row]')) { e.preventDefault(); select(e.target.dataset.id); }
    });
    /* aksi di panel */
    panelEl.addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        const it = cur();
        if (b && !b.disabled && it && cfg.actions[b.dataset.act]) cfg.actions[b.dataset.act](it, b);
    });
    /* draft form (Laporan Kasus) disimpan saat diubah */
    panelEl.addEventListener('input', e => {
        const f = e.target.dataset.draft, it = cur();
        if (!f || !it) return;
        it.draft[f] = e.target.value; ctx.save();
        if (f === 'alasan') { const err = $('[data-draft-error]', panelEl); if (err) err.classList.add('hidden'); e.target.removeAttribute('aria-invalid'); }
    });

    /* ----- chip filter ----- */
    const group = $('[data-chip-group]');
    const setActive = (chip, on) => { chip.classList.remove(...ACTIVE, ...INACTIVE); chip.classList.add(...(on ? ACTIVE : INACTIVE)); };

    if (group && group.querySelector('[data-options]')) {          // chip dropdown
        group.classList.add('relative');
        const chips = [...group.querySelectorAll('button[data-options]')];
        const sel = {};
        let menu = null, openChip = null;
        chips.forEach(chip => {
            chip._label = chip.textContent.trim();
            chip._opts = chip.dataset.options.split(';').map(o => { const [l, v] = o.split('='); return { label: l.trim(), value: v.trim() }; });
            chip._def = parseInt(chip.dataset.default ?? '0', 10);
            sel[chip.dataset.key] = chip._def;
            chip.innerHTML = '<span data-chip-label></span><span class="ml-1.5 text-[10px]" aria-hidden="true">▾</span>';
            chip.querySelector('[data-chip-label]').textContent = chip._label;
            chip.setAttribute('aria-haspopup', 'menu'); chip.setAttribute('aria-expanded', 'false');
            chip.addEventListener('click', e => { e.stopPropagation(); openChip === chip ? closeMenu() : openMenu(chip); });
        });
        const recompute = () => {
            let sort = null; const fl = [];
            chips.forEach(c => { const o = c._opts[sel[c.dataset.key]]; if (!o) return; if (c.dataset.key === 'sort') sort = o.value; else if (o.value !== '*') fl.push([c.dataset.key, o.value]); });
            view = { sort, match: r => fl.every(([k, v]) => (r.dataset[k] || '').split(' ').includes(v)) };
        };
        const refreshChip = chip => {
            const k = chip.dataset.key, idx = sel[k], o = chip._opts[idx];
            chip.querySelector('[data-chip-label]').textContent = (idx === chip._def || !o) ? chip._label : o.label;
            setActive(chip, !!o && (k === 'sort' || o.value !== '*'));
        };
        function closeMenu(focus) {
            if (menu) { menu.remove(); menu = null; }
            if (openChip) { openChip.setAttribute('aria-expanded', 'false'); if (focus) openChip.focus(); openChip = null; }
        }
        function openMenu(chip) {
            closeMenu();
            const k = chip.dataset.key;
            menu = document.createElement('div');
            menu.setAttribute('role', 'menu');
            menu.className = 'absolute z-20 min-w-[12rem] bg-white border border-gray-200 rounded-xl shadow-lg py-1';
            menu.style.left = chip.offsetLeft + 'px';
            menu.style.top = (chip.offsetTop + chip.offsetHeight + 6) + 'px';
            chip._opts.forEach((o, i) => {
                const on = i === sel[k];
                const b = document.createElement('button');
                b.type = 'button'; b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', String(on));
                b.className = 'w-full flex items-center justify-between gap-3 px-4 py-2 text-sm text-left hover:bg-gray-50 ' + (on ? 'font-semibold text-gray-900' : 'text-gray-700');
                b.innerHTML = '<span></span><span class="text-[#166534]"></span>';
                b.children[0].textContent = o.label; b.children[1].textContent = on ? '✓' : '';
                b.addEventListener('click', e => { e.stopPropagation(); sel[k] = i; refreshChip(chip); recompute(); closeMenu(true); page = 1; refresh(); });
                menu.appendChild(b);
            });
            group.appendChild(menu);
            chip.setAttribute('aria-expanded', 'true'); openChip = chip;
        }
        document.addEventListener('click', () => closeMenu());
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(true); });
        recompute();
        chipApi = { reveal(fake) {
            chips.forEach(c => {
                if (c.dataset.key === 'sort') return;
                const i = c._opts.findIndex(o => o.value === '*');
                if (i >= 0) { sel[c.dataset.key] = i; refreshChip(c); }
            });
            recompute();
            return view.match(fake);
        } };
    } else if (group) {                                              // chip tab
        const chips = [...group.querySelectorAll('button')];
        const use = chip => {
            const f = chip.dataset.filter;
            view = { sort: chip.dataset.sort || null, match: r => f === 'all' || (r.dataset.tags || '').split(' ').includes(f) };
        };
        chips.forEach(chip => chip.addEventListener('click', () => {
            chips.forEach(c => { setActive(c, false); c.removeAttribute('aria-pressed'); });
            setActive(chip, true); chip.setAttribute('aria-pressed', 'true');
            use(chip); page = 1; refresh();
        }));
        const first = chips.find(c => c.classList.contains('bg-[#E6F4EA]'));
        if (first) use(first);
        chipApi = { reveal(fake) {
            const c = chips.find(x => x.dataset.filter === 'all' || (fake.dataset.tags || '').split(' ').includes(x.dataset.filter));
            if (!c) return false;
            c.click();
            return true;
        } };
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { if (page > 1) goPage(page - 1); });
    if (nextBtn) nextBtn.addEventListener('click', () => goPage(page + 1));

    window.__tcGoto = reveal;
    window.addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (h) reveal(h); });

    refresh();
    const h0 = decodeURIComponent(location.hash.slice(1));
    if (h0) reveal(h0);
}

/* ---------- 5. Navigasi, pencarian, notifikasi, profil ---------- */
const CUR = location.pathname.split('/').pop() || 'index.html';
function navigate(href) {
    const [file, hash] = href.split('#');
    if (file === CUR && hash && window.__tcGoto) window.__tcGoto(decodeURIComponent(hash));
    else location.href = href;
}
const DEMO_EMAIL = 'admin@titipcerita.com';
const DEMO_PASS  = '12345678';
const readJSON = (k, d) => { try { const v = JSON.parse(sessionStorage.getItem(STORE + k)); return v ?? d; } catch (e) { return d; } };
const currentPass = () => readJSON('pw', DEMO_PASS);
const writeJSON = (k, v) => { try { sessionStorage.setItem(STORE + k, JSON.stringify(v)); return true; } catch (e) { return false; } };

/* ----- pencarian sidebar ----- */
const SEARCH = {
    verifikasi: { file: 'verifikasi.html', map: it => ({ id: it.id, title: `${it.nama} · ${it.id}`, sub: `Verifikasi Buddy · ${it.status}`, hay: [it.nama, it.id, it.layanan] }) },
    laporan:    { file: 'laporan-kasus.html', map: it => ({ id: it.id, title: `${it.id} · ${it.jenis}`, sub: `Laporan Kasus · ${it.status}`, hay: [it.id, it.jenis, it.konten, it.moderator, it.pj] }) },
    kelola:     { file: 'kelola-pengguna.html', map: it => ({ id: it.id, title: `${it.nama} · ${it.id}`, sub: `Kelola Pengguna · ${it.peran} · ${it.status}`, hay: [it.nama, it.id, it.peran] }) },
    pemesanan:  { file: 'pemesanan.html', map: it => ({ id: it.id, title: `${it.id} · ${it.layanan}`, sub: `Pemesanan · ${it.pengguna} / ${it.buddy} · ${it.bayarStatus}`, hay: [it.id, it.pengguna, it.buddy, it.penggunaId, it.buddyId, it.trx, it.layanan] }) }
};
function loadItems(name) {
    const st = readJSON(name, null);
    return st && st.items ? st.items : PAGES[name]({}).defaults().items;
}
function runSearch(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const out = [];
    Object.entries(SEARCH).forEach(([name, def]) => loadItems(name).forEach(it => {
        const m = def.map(it);
        let score = 0;
        m.hay.filter(Boolean).map(x => String(x).toLowerCase()).forEach(h => {
            if (h === q) score = Math.max(score, 4);
            else if (h.startsWith(q)) score = Math.max(score, 3);
            else if (h.split(/[\s·\/-]+/).some(w => w.startsWith(q))) score = Math.max(score, 2);
            else if (h.includes(q)) score = Math.max(score, 1);
        });
        if (score) out.push({ score, title: m.title, sub: m.sub, href: `${def.file}#${encodeURIComponent(m.id)}` });
    }));
    return out.sort((a, b) => b.score - a.score).slice(0, 8);
}
function initSearch() {
    const input = $('aside input[type="text"]');
    if (!input) return;
    const wrap = input.parentElement;
    input.setAttribute('aria-label', 'Cari pengguna, buddy, laporan, atau pemesanan');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', 'search-results');
    input.setAttribute('autocomplete', 'off');
    const box = document.createElement('div');
    box.id = 'search-results';
    box.setAttribute('role', 'listbox');
    box.className = 'hidden absolute left-2 right-2 top-full mt-1 z-30 bg-white border border-gray-200 rounded-xl shadow-lg py-1 max-h-80 overflow-y-auto';
    wrap.appendChild(box);
    let results = [], active = -1;

    const close = () => { box.classList.add('hidden'); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
    const choose = r => { close(); input.value = ''; navigate(r.href); };
    function paint() {
        box.innerHTML = '';
        if (!results.length) {
            const p = document.createElement('p');
            p.className = 'px-4 py-3 text-sm text-gray-500';
            p.textContent = `Tidak ada hasil untuk “${input.value.trim()}”.`;
            box.appendChild(p);
        }
        results.forEach((r, i) => {
            const b = document.createElement('button');
            b.type = 'button'; b.id = 'sr-' + i; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(i === active));
            b.className = 'w-full text-left px-4 py-2 hover:bg-gray-50 ' + (i === active ? 'bg-gray-100' : '');
            b.innerHTML = '<span class="block text-sm font-medium text-gray-900 truncate"></span><span class="block text-xs text-gray-500 truncate"></span>';
            b.children[0].textContent = r.title; b.children[1].textContent = r.sub;
            b.addEventListener('click', () => choose(r));
            box.appendChild(b);
        });
        box.classList.remove('hidden');
        input.setAttribute('aria-expanded', 'true');
        if (active >= 0) input.setAttribute('aria-activedescendant', 'sr-' + active);
    }
    input.addEventListener('input', () => {
        if (!input.value.trim()) { close(); return; }
        results = runSearch(input.value); active = -1; paint();
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'Escape') { close(); input.value = ''; return; }
        if (box.classList.contains('hidden') || !results.length) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % results.length; paint(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + results.length) % results.length; paint(); }
        else if (e.key === 'Enter') { e.preventDefault(); choose(results[active >= 0 ? active : 0]); }
    });
    document.addEventListener('click', e => { if (!wrap.contains(e.target)) close(); });
}

/* ----- notifikasi & menu profil di header ----- */
const NOTIFS = [
    { id: 'n1', title: 'Eskalasi keselamatan KD-014', sub: 'U-1042 · rujukan profesional belum dikonfirmasi', time: '10.12', href: 'kelola-pengguna.html#U-1042' },
    { id: 'n2', title: 'Refund menunggu tinjauan', sub: 'BK-2420 · Bima · Rp20.000', time: '10.02', href: 'pemesanan.html#BK-2420' },
    { id: 'n3', title: 'Laporan baru berprioritas tinggi', sub: 'LP-083 · Perundungan · Dina', time: '09.48', href: 'laporan-kasus.html#LP-083' },
    { id: 'n4', title: 'Calon buddy baru mendaftar', sub: 'Reza · BD-031 · menunggu verifikasi', time: '09.25', href: 'verifikasi.html#BD-031' },
    { id: 'n5', title: 'Pengingat sesi hari ini', sub: '11.00 · ID 0005 dengan Amara Nadin', time: '08.45', href: 'index.html', read: true }
];
const popups = [];
function makePopup(trigger, wrap, build) {
    let el = null;
    const p = {
        close() { if (el) { el.remove(); el = null; } trigger.setAttribute('aria-expanded', 'false'); },
        has(t) { return (el && el.contains(t)) || trigger.contains(t); },
        open() {
            popups.forEach(x => x !== p && x.close());
            el = document.createElement('div');
            el.className = 'absolute right-0 top-full mt-2 z-30 bg-white border border-gray-200 rounded-xl shadow-lg';
            build(el, p);
            wrap.appendChild(el);
            trigger.setAttribute('aria-expanded', 'true');
        }
    };
    trigger.addEventListener('click', e => { e.stopPropagation(); el ? p.close() : p.open(); });
    popups.push(p);
    return p;
}
function initHeader() {
    const hdr = $('main header > div');
    if (!hdr || hdr.children.length < 2) return;
    const bell = hdr.children[0], profile = hdr.children[1];
    const relWrap = el => { const w = document.createElement('div'); w.className = 'relative'; el.parentNode.insertBefore(w, el); w.appendChild(el); return w; };
    const bellWrap = relWrap(bell), profWrap = relWrap(profile);

    /* lonceng */
    bell.classList.add('relative');
    bell.setAttribute('aria-haspopup', 'true'); bell.setAttribute('aria-expanded', 'false');
    const dot = document.createElement('span');
    dot.className = 'absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center';
    bell.appendChild(dot);
    const readIds = () => readJSON('notif', NOTIFS.filter(n => n.read).map(n => n.id));
    const unread = () => NOTIFS.filter(n => !readIds().includes(n.id)).length;
    const paintBadge = () => {
        const n = unread();
        dot.textContent = n; dot.classList.toggle('hidden', n === 0);
        bell.setAttribute('aria-label', n ? `Notifikasi, ${n} belum dibaca` : 'Notifikasi, tidak ada yang baru');
    };
    paintBadge();
    makePopup(bell, bellWrap, (el, pop) => {
        el.classList.add('w-80');
        const draw = () => {
            const read = readIds();
            el.innerHTML = `<div class="px-4 py-3 flex items-center justify-between border-b border-gray-100"><h3 class="font-semibold text-sm">Notifikasi</h3><button type="button" data-mark-all class="text-xs font-medium text-[#3730A3] hover:underline">Tandai semua dibaca</button></div><ul></ul>`;
            const ul = $('ul', el);
            NOTIFS.forEach(n => {
                const isNew = !read.includes(n.id);
                const li = document.createElement('li');
                li.innerHTML = `<button type="button" class="w-full text-left flex gap-3 px-4 py-3 hover:bg-gray-50 border-b border-gray-50"><span class="mt-1.5 w-2 h-2 shrink-0 rounded-full ${isNew ? 'bg-red-500' : 'bg-transparent'}" aria-hidden="true"></span><span class="min-w-0 flex-1"><span class="block text-sm ${isNew ? 'font-semibold' : 'font-medium text-gray-700'}"></span><span class="block text-xs text-gray-500 mt-0.5"></span></span><span class="text-xs text-gray-400 shrink-0"></span></button>`;
                const [t, sub] = li.querySelectorAll('span.block');
                t.textContent = n.title; sub.textContent = n.sub;
                li.querySelector('span.shrink-0:last-child').textContent = n.time;
                li.firstChild.addEventListener('click', () => {
                    writeJSON('notif', [...new Set([...readIds(), n.id])]); paintBadge(); pop.close(); navigate(n.href);
                });
                ul.appendChild(li);
            });
            $('[data-mark-all]', el).addEventListener('click', () => { writeJSON('notif', NOTIFS.map(n => n.id)); paintBadge(); draw(); });
        };
        draw();
    });

    /* profil */
    profile.setAttribute('role', 'button'); profile.setAttribute('tabindex', '0');
    profile.setAttribute('aria-haspopup', 'menu'); profile.setAttribute('aria-expanded', 'false');
    profile.classList.add('cursor-pointer', 'hover:bg-gray-50');
    profile.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); profile.click(); } });
    makePopup(profile, profWrap, el => {
        el.classList.add('w-48', 'py-1');
        el.setAttribute('role', 'menu');
        el.innerHTML = '<a role="menuitem" href="pengaturan.html" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Pengaturan</a><a role="menuitem" href="keluar.html" class="block px-4 py-2 text-sm text-red-500 hover:bg-red-50">Keluar</a>';
    });

    document.addEventListener('click', e => popups.forEach(p => { if (!p.has(e.target)) p.close(); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') popups.forEach(p => p.close()); });
}

/* ----- profil admin (nama di header, sapaan, foto) ----- */
function applyProfile() {
    const pr = readJSON('profile', null);
    if (!pr) return;
    document.querySelectorAll('[data-user-name]').forEach(el => { el.textContent = pr.nama; });
    document.querySelectorAll('[data-user-first]').forEach(el => { el.textContent = (pr.nama || '').split(' ')[0]; });
    if (pr.foto) {
        const holder = $('main header > div')?.children[1] || $('main header [role="button"]');
        const target = holder && (holder.querySelector('img[data-avatar]') || holder.querySelector('svg, i'));
        if (target) {
            if (target.tagName === 'IMG') target.src = pr.foto;
            else { const img = document.createElement('img'); img.dataset.avatar = '1'; img.alt = ''; img.src = pr.foto; img.className = 'w-6 h-6 rounded-full object-cover'; target.replaceWith(img); }
        }
    }
}

/* ----- validasi form ----- */
function fieldError(input, msg) {
    let p = input.parentElement.querySelector(`[data-err-for="${input.id}"]`);
    if (!msg) { if (p) p.remove(); input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); return; }
    if (!p) {
        p = document.createElement('p');
        p.dataset.errFor = input.id; p.id = 'err-' + input.id;
        p.className = 'text-xs text-red-600 mt-1';
        input.insertAdjacentElement('afterend', p);
    }
    p.textContent = msg;
    input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', p.id);
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function checkAll(rules) {   // rules: [[input, msg|null], ...] -> true jika semua lolos
    let first = null;
    rules.forEach(([el, msg]) => { fieldError(el, msg); if (msg && !first) first = el; });
    if (first) first.focus();
    return !first;
}

/* ----- halaman Pengaturan ----- */
function initSettings() {
    const nama = $('#p-nama'), email = $('#p-email'), telp = $('#p-telp');
    const lama = $('#s-lama'), baru = $('#s-baru'), konf = $('#s-konfirmasi');
    const avatar = $('#avatar-preview'), file = $('#p-foto'), photoErr = $('#photo-err');
    if (!nama) return;
    const avatarDefault = avatar.innerHTML;
    let saved = readJSON('profile', null);
    let pendingFoto = saved ? saved.foto || '' : '';

    const paintAvatar = src => {
        avatar.innerHTML = src ? '<img alt="Foto profil" class="w-full h-full object-cover">' : avatarDefault;
        if (src) avatar.firstChild.src = src;
        icons();
    };
    if (saved) {
        nama.value = nama.defaultValue = saved.nama; email.value = email.defaultValue = saved.email; telp.value = telp.defaultValue = saved.telp;
        paintAvatar(saved.foto);
    }

    /* foto */
    $('[data-act="pick-photo"]').addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
        const f = file.files[0];
        photoErr.textContent = '';
        if (!f) return;
        if (!['image/jpeg', 'image/png'].includes(f.type)) { photoErr.textContent = 'Format harus JPG atau PNG.'; file.value = ''; return; }
        if (f.size > 2 * 1024 * 1024) { photoErr.textContent = 'Ukuran foto maksimal 2MB.'; file.value = ''; return; }
        const rd = new FileReader();
        rd.onload = () => { pendingFoto = rd.result; paintAvatar(pendingFoto); };
        rd.readAsDataURL(f);
    });

    /* simpan profil */
    $('[data-act="save-profile"]').addEventListener('click', () => {
        const digits = telp.value.replace(/\D/g, '');
        const ok = checkAll([
            [nama,  nama.value.trim() ? null : 'Nama lengkap wajib diisi.'],
            [email, !email.value.trim() ? 'Alamat email wajib diisi.' : EMAIL_RE.test(email.value.trim()) ? null : 'Format email belum benar, contoh: nama@titipcerita.com.'],
            [telp,  telp.value.trim() && (digits.length < 9 || digits.length > 15) ? 'Nomor telepon harus 9–15 digit.' : null]
        ]);
        if (!ok) return;
        const data = { nama: nama.value.trim(), email: email.value.trim(), telp: telp.value.trim(), foto: pendingFoto };
        if (!writeJSON('profile', data)) { data.foto = ''; writeJSON('profile', data); toast('Profil disimpan, tetapi foto terlalu besar untuk disimpan sementara.'); }
        else toast('Profil berhasil disimpan.');
        saved = data;
        nama.defaultValue = data.nama; email.defaultValue = data.email; telp.defaultValue = data.telp;
        applyProfile();
    });
    /* batal profil */
    $('[data-reset-inputs]').addEventListener('click', () => {
        [nama, email, telp].forEach(i => { i.value = i.defaultValue; fieldError(i, null); });
        photoErr.textContent = ''; file.value = '';
        pendingFoto = saved ? saved.foto || '' : '';
        paintAvatar(pendingFoto);
    });

    /* kata sandi */
    $('[data-act="save-password"]').addEventListener('click', () => {
        const ok = checkAll([
            [lama,  !lama.value ? 'Kata sandi saat ini wajib diisi.' : lama.value !== currentPass() ? 'Kata sandi saat ini salah.' : null],
            [baru,  baru.value.length < 8 ? 'Kata sandi baru minimal 8 karakter.' : baru.value === lama.value ? 'Kata sandi baru harus berbeda dari yang lama.' : null],
            [konf,  konf.value === baru.value && konf.value ? null : 'Konfirmasi tidak sama dengan kata sandi baru.']
        ]);
        if (!ok) return;
        writeJSON('pw', baru.value);
        [lama, baru, konf].forEach(i => { i.value = ''; });
        toast('Kata sandi berhasil diperbarui.');
    });
    [lama, baru, konf, nama, email, telp].forEach(i => i.addEventListener('input', () => fieldError(i, null)));

    /* preferensi notifikasi */
    const prefs = [...document.querySelectorAll('[data-pref]')];
    const sp = readJSON('prefs', null);
    if (sp) prefs.forEach(c => { c.checked = !!sp[c.dataset.pref]; });
    $('[data-act="save-prefs"]').addEventListener('click', () => {
        const v = {}; prefs.forEach(c => { v[c.dataset.pref] = c.checked; });
        writeJSON('prefs', v);
        toast('Preferensi notifikasi disimpan.');
    });
}

/* ----- halaman Login ----- */
function initLogin() {
    const form = $('#login-form');
    if (!form) return;
    const email = $('#l-email'), pass = $('#l-pass'), btn = $('#l-submit'), tog = $('#l-toggle');
    const err = $('#l-error');
    const goNext = () => {
        let nxt = null;
        try { nxt = sessionStorage.getItem('tc-next'); sessionStorage.removeItem('tc-next'); } catch (e) { /* abaikan */ }
        location.replace(/^[a-z-]+\.html(#[A-Za-z0-9_-]+)?$/.test(nxt || '') && nxt !== 'login.html' ? nxt : 'index.html');
    };
    if (sessionStorage.getItem('tc-auth') === '1') { goNext(); return; }
    tog.addEventListener('click', () => {
        const show = pass.type === 'password';
        pass.type = show ? 'text' : 'password';
        tog.textContent = show ? 'Sembunyikan' : 'Tampilkan';
        tog.setAttribute('aria-pressed', String(show));
    });
    [email, pass].forEach(i => i.addEventListener('input', () => { fieldError(i, null); err.classList.add('hidden'); }));
    form.addEventListener('submit', e => {
        e.preventDefault();
        const ok = checkAll([
            [email, !email.value.trim() ? 'Email wajib diisi.' : EMAIL_RE.test(email.value.trim()) ? null : 'Format email belum benar.'],
            [pass,  pass.value ? null : 'Kata sandi wajib diisi.']
        ]);
        if (!ok) return;
        if (email.value.trim().toLowerCase() !== DEMO_EMAIL || pass.value !== currentPass()) {
            err.textContent = 'Email atau kata sandi salah. Periksa kembali lalu coba lagi.';
            err.classList.remove('hidden');
            pass.value = ''; pass.focus();
            return;
        }
        btn.disabled = true; btn.textContent = 'Memproses…'; btn.classList.add('opacity-70');
        try { sessionStorage.setItem('tc-auth', '1'); } catch (err) { /* abaikan */ }
        setTimeout(goNext, 600);
    });
}

/* ----- Dashboard: angka & prioritas dihitung dari data halaman lain ----- */
function initDashboard() {
    const $d = id => $(`[data-dash="${id}"]`);
    const BASE_LAP = 5 / 1.3, BASE_KASUS = 2 / 0.3;       // pembanding "kemarin" agar tren desain (+30%, -70%) tetap cocok
    const setTrend = (el, v, base) => {
        const pct = Math.round((v - base) / base * 100);
        const tone = pct > 0 ? 'bg-red-50 text-red-600' : pct < 0 ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-600';
        el.className = `flex items-center text-xs font-medium px-2 py-1 rounded-md ${tone}`;
        el.textContent = `${pct > 0 ? '↑ +' : pct < 0 ? '↓ ' : '– '}${pct}%`;
    };
    const priorityItem = (o, last) => `
        <div class="${last ? '' : 'border-b border-gray-100 pb-6 mb-6'}">
            <span class="${o.tone} text-xs font-semibold px-2.5 py-1 rounded-md">${esc(o.label)}</span>
            <h4 class="font-semibold text-lg mt-3">${esc(o.title)}</h4>
            <p class="text-sm text-gray-500 mt-1">${esc(o.meta)}</p>
            <p class="text-sm text-gray-700 mt-2">${esc(o.desc)}</p>
            <a href="${o.href}" class="inline-block mt-4 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">${esc(o.btn)}</a>
        </div>`;
    function render() {
        const verif = loadItems('verifikasi').filter(i => i.status === 'Menunggu').length;
        const lap = loadItems('laporan'), lapDef = PAGES.laporan({}).defaults().items, kel = loadItems('kelola');
        const open = a => a.filter(i => i.status !== 'Selesai').length;
        const lapOpen = 5 + (open(lap) - open(lapDef));
        const kasus = lap.filter(i => i.status === 'Dialihkan').length + kel.filter(safetyActive).length;
        $d('verif').textContent = verif;
        $d('lap').textContent = lapOpen;
        $d('kasus').textContent = kasus;
        setTrend($d('lap-trend'), lapOpen, BASE_LAP);
        setTrend($d('kasus-trend'), kasus, BASE_KASUS);

        const items = [];
        kel.filter(safetyActive).forEach(u => items.push({
            tone: 'bg-red-50 text-red-600', label: 'Prioritas tinggi', title: 'Tindak lanjut eskalasi keselamatan',
            meta: `${SAFETY.caseId} · ${u.id} · ${SAFETY.time} WIB · ${SAFETY.handler}`, desc: 'Rujukan profesional belum dikonfirmasi.',
            btn: 'Buka kasus darurat →', href: `kelola-pengguna.html#${u.id}` }));
        lap.filter(l => l.status === 'Baru' || l.status === 'Investigasi')
           .sort((x, y) => (y.prio === 'Tinggi') - (x.prio === 'Tinggi') || y.time.localeCompare(x.time))
           .forEach(l => items.push({
               tone: 'bg-blue-50 text-blue-600', label: l.status, title: `Tinjau laporan ${l.jenis.toLowerCase()}`,
               meta: `${l.id} · ${l.kind === 'komentar' ? 'Komentar komunitas' : 'Posting komunitas'} · ${l.masuk.split(' · ')[1]} WIB · ${l.pj || 'Belum ditugaskan'}`,
               desc: 'Ringkasan konten tersedia; bukan percakapan pribadi.', btn: 'Buka moderasi →', href: `laporan-kasus.html#${l.id}` }));
        const shown = items.slice(0, 2);
        $('#dash-priority').innerHTML = shown.length
            ? shown.map((o, i) => priorityItem(o, i === shown.length - 1)).join('')
            : '<p class="text-sm text-gray-500 py-4">Semua tindak lanjut prioritas sudah ditangani. Kerja bagus!</p>';
    }
    render();
    window.addEventListener('pageshow', e => { if (e.persisted) render(); });
}

function initCommon() {
    document.querySelectorAll('[data-reset-demo]').forEach(btn => btn.addEventListener('click', () => {
        try { Object.keys(sessionStorage).filter(k => k.startsWith(STORE)).forEach(k => sessionStorage.removeItem(k)); } catch (e) { /* abaikan */ }
        toast('Data demo dikembalikan ke kondisi awal.');
    }));
    document.querySelectorAll('[data-logout]').forEach(a => a.addEventListener('click', () => { try { sessionStorage.removeItem('tc-auth'); } catch (e) { /* abaikan */ } }));
    document.querySelectorAll('[data-act="forgot"]').forEach(b => b.addEventListener('click', () =>
        openModal({ title: 'Lupa kata sandi?', message: 'Hubungi administrator utama TitipCerita untuk mengatur ulang kata sandi akun admin Anda.', cancelText: 'Tutup' })));
}

document.addEventListener('DOMContentLoaded', () => {
    const name = document.body.dataset.page;
    try {   // cadangan penjaga login (penjaga utama ada di <head> tiap halaman)
        if (name !== 'login' && sessionStorage.getItem('tc-auth') !== '1') { location.replace('login.html'); return; }
    } catch (e) { /* abaikan */ }
    if (name && PAGES[name]) initTablePage(name);
    initCommon();
    initSearch();
    initHeader();
    applyProfile();
    if (name === 'pengaturan') initSettings();
    if (name === 'login') initLogin();
    if (name === 'dashboard') initDashboard();
});
})();