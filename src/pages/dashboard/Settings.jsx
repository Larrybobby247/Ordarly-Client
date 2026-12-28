import { useCallback, useEffect, useState } from 'react';
import { api, STATES } from '../../lib/api';
import { useDash } from '../../components/DashboardLayout';
import { Alert, Field, Badge } from '../../components/ui';
import ImageField from '../../components/ImageField';
import PlaceSearch from '../../components/PlaceSearch';
import NotifyBanner from '../../components/NotifyBanner';
import { Link } from 'react-router-dom';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const IN_PROGRESS = ['pending_dns', 'verifying', 'verified', 'configuring'];
const STATUS_COLOR = { active: 'green', failed: 'red' };
const STEP_DOT = { done: 'bg-brand-500 text-white', waiting: 'bg-amber-400 text-white', error: 'bg-red-500 text-white', todo: 'bg-black/10 text-ink-500' };

// The server returns a "view" of the domain: { domain, status, label, steps[], records[], issue, url, note, available }.
// Everything below tolerates missing fields, so an unexpected reply can never blank the Settings page.
function CustomDomain({ isPro }) {
  const [info, setInfo] = useState(null); const [domain, setDomain] = useState(''); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false); const [available, setAvailable] = useState(true);
  const apply = (d) => { if (d && typeof d === 'object') { setInfo(d.domain ? d : null); if (d.available === false) setAvailable(false); } };
  const reload = useCallback(() => api.get('/restaurant/custom-domain').then((d) => { apply(d); if (d?.domain) setDomain(d.domain); }).catch((e) => setMsg({ kind: 'error', text: e.message })).finally(() => setLoaded(true)), []);
  useEffect(() => { reload(); }, [reload]);
  // Ordarly checks automatically in the background; while setup is in progress the page just refreshes the status now and then.
  useEffect(() => {
    if (!info || !IN_PROGRESS.includes(info.status)) return undefined;
    const t = setInterval(() => { api.get('/restaurant/custom-domain').then(apply).catch(() => {}); }, 20000);
    return () => clearInterval(t);
  }, [info?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (fn) => { setBusy(true); setMsg(null); try { await fn(); } catch (e) { setMsg({ kind: 'error', text: e.message }); } finally { setBusy(false); } };
  const records = Array.isArray(info?.records) ? info.records : []; const steps = Array.isArray(info?.steps) ? info.steps : [];
  const copy = (t) => navigator.clipboard?.writeText(t).then(() => setMsg({ kind: 'ok', text: 'Copied.' })).catch(() => {});
  return (
    <div className="card p-6">
      <div className="mb-1 flex items-center gap-2"><h3 className="font-bold">Custom domain</h3><Badge color="amber">Pro</Badge></div>
      <p className="mb-4 text-sm text-ink-500">Serve your ordering page from your own domain, like <b>order.yourrestaurant.com</b>.</p>
      {!isPro && !info ? (
        <div className="rounded-2xl bg-tomato-50 p-4 text-sm">Custom domains are available on Pro. <Link to="/dashboard/subscription" className="font-semibold text-tomato-600 underline">Upgrade</Link></div>
      ) : !loaded ? <p className="text-sm text-ink-500">Loading…</p> : (
        <div className="space-y-4">
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          {!available && <Alert kind="info">Custom domains are not switched on for this server yet. Please contact Ordarly support.</Alert>}
          {!isPro && <Alert kind="info">Your plan no longer includes custom domains. You can still see or remove this domain. <Link to="/dashboard/subscription" className="underline">Upgrade</Link></Alert>}
          {!info && isPro && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input className="input" placeholder="order.yourrestaurant.com" value={domain} onChange={(e) => setDomain(e.target.value)} />
              <button className="btn-primary" disabled={busy || !domain.trim()} onClick={() => run(async () => { apply(await api.put('/restaurant/custom-domain', { domain: domain.trim() })); })}>{busy ? 'Connecting…' : 'Connect'}</button>
            </div>
          )}
          {info && (
            <div className="space-y-4 rounded-2xl bg-mint-50 p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2"><b className="break-all">{info.domain}</b><Badge color={STATUS_COLOR[info.status] || 'amber'}>{info.label || info.status}</Badge></div>
              {steps.length > 0 && (
                <ol className="grid gap-2 sm:grid-cols-5">{steps.map((st, i) => (
                  <li key={st.key} className="flex items-center gap-2 text-xs"><span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${STEP_DOT[st.state] || STEP_DOT.todo}`}>{st.state === 'done' ? '✓' : i + 1}</span><span className={st.state === 'todo' ? 'text-ink-500' : 'font-semibold'}>{st.label}</span></li>))}</ol>
              )}
              {info.issue && info.status !== 'active' && <Alert kind={info.status === 'failed' ? 'error' : 'info'}>{info.issue}</Alert>}
              {info.status === 'active' ? (
                <p>Your domain is live. {info.url && <a className="font-semibold underline" href={info.url} target="_blank" rel="noreferrer">Open {info.url.replace('https://', '')}</a>}</p>
              ) : info.status === 'failed' ? (
                <p className="text-ink-500">Setup was stopped. Press <b>Try again</b> to restart it, then add the records below.</p>
              ) : (
                <p className="text-ink-500">Add these records at your domain provider (where you bought the domain). Ordarly checks automatically, so you can close this page.</p>
              )}
              {records.length > 0 && info.status !== 'active' && (
                <div className="space-y-2">{records.map((r) => (
                  <div key={r.id || `${r.type}-${r.host}`} className="rounded-xl bg-white p-3">
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-xs"><b>{r.title || r.type}</b>{r.done ? <Badge color="green">Done</Badge> : <Badge color="amber">To do</Badge>}</div>
                    <div className="grid gap-1 text-xs sm:grid-cols-[70px_1fr]">
                      <span className="text-ink-500">Type</span><b>{r.type}</b>
                      <span className="text-ink-500">Host / Name</span><span className="break-all"><b>{r.hostLabel || r.host}</b>{r.hostLabel && r.hostLabel !== r.host ? <span className="text-ink-500"> (full name: {r.host})</span> : null} <button type="button" className="ml-1 underline" onClick={() => copy(r.hostLabel || r.host)}>Copy</button></span>
                      <span className="text-ink-500">Value</span><span className="break-all"><b>{r.value}</b> <button type="button" className="ml-1 underline" onClick={() => copy(r.value)}>Copy</button></span>
                    </div>
                    {r.note && <p className="mt-1 text-[11px] text-ink-500">{r.note}</p>}
                  </div>))}</div>
              )}
              {info.note && info.status !== 'active' && <p className="text-xs text-ink-500">{info.note}</p>}
              <div className="flex flex-wrap gap-2">
                {isPro && info.status === 'failed'
                  ? <button className="btn-primary" disabled={busy} onClick={() => run(async () => { apply(await api.put('/restaurant/custom-domain', { domain: info.domain })); })}>Try again</button>
                  : isPro && info.status !== 'active' && <button className="btn-dark" disabled={busy} onClick={() => run(async () => { const r = await api.post('/restaurant/custom-domain/verify'); apply(r); setMsg(r.status === 'active' ? { kind: 'ok', text: 'Your domain is live.' } : { kind: 'info', text: r.issue || 'Checked. Nothing has changed yet. DNS updates can take a while.' }); })}>{busy ? 'Checking…' : 'Check now'}</button>}
                <button className="btn-ghost" disabled={busy} onClick={() => window.confirm('Remove this custom domain?') && run(async () => { const r = await api.del('/restaurant/custom-domain'); apply(r?.domain ? r : null); setInfo(r?.domain ? r : null); setDomain(''); })}>Remove</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  const { data, reload } = useDash(); const r = data.restaurant;
  const [f, setF] = useState({ name: r.name, description: r.description || '', phone: r.phone || '', email: r.email || '', whatsapp: r.whatsapp || '', address: r.address || '', state: r.state || 'Lagos', logo: r.logo || '', cover: r.cover || '', acceptingOrders: r.acceptingOrders, placeId: '', sessionToken: '', openingHours: r.openingHours?.length ? r.openingHours : DAYS.map((_, day) => ({ day, open: '09:00', close: '21:00', closed: false })) });
  const [slug, setSlug] = useState(r.slug); const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const searchPlaces = useCallback((input, sessionToken) => api.post('/restaurant/places/autocomplete', { input, sessionToken }).then((x) => x.suggestions || x), []);
  const save = async (e) => {
    e.preventDefault(); setMsg(null);
    try { const body = { ...f }; if (!body.placeId) { delete body.placeId; delete body.sessionToken; } await api.patch('/restaurant', body); await reload(); setMsg({ kind: 'ok', text: 'Saved.' }); } catch (x) { setMsg({ kind: 'error', text: x.message }); }
  };
  const saveSlug = async () => { try { await api.patch('/restaurant/slug', { slug }); await reload(); setMsg({ kind: 'ok', text: 'Page link updated. Old link no longer works.' }); } catch (x) { setMsg({ kind: 'error', text: x.message }); } };
  const setHour = (i, k, v) => setF({ ...f, openingHours: f.openingHours.map((h, j) => (j === i ? { ...h, [k]: v } : h)) });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <form onSubmit={save} className="card space-y-4 p-6">
        <h3 className="font-bold">Restaurant profile</h3>
        <Field label="Restaurant name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
        <Field label="Description"><textarea rows={3} className="input" value={f.description} onChange={set('description')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact phone"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Contact email"><input className="input" type="email" value={f.email} onChange={set('email')} /></Field>
          <Field label="WhatsApp number" hint="Include the country code, e.g. 2348012345678"><input className="input" value={f.whatsapp} onChange={set('whatsapp')} /></Field>
          <Field label="State"><select className="input" value={f.state} onChange={set('state')}>{STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        </div>
        <Field label="Address" hint="Start typing and pick from the list to update your delivery starting point. Typing without picking only changes the text shown on your page.">
          <PlaceSearch id="settings-address" search={searchPlaces} initial={r.address || ''} placeholder="Search your restaurant address"
            onText={(t) => setF((x) => ({ ...x, address: t, placeId: '', sessionToken: '' }))}
            onPick={(s, sessionToken) => { if (s) setF((x) => ({ ...x, address: s.text || `${s.main}, ${s.secondary}`, placeId: s.placeId, sessionToken })); }} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageField label="Logo" value={f.logo} onChange={(v) => setF({ ...f, logo: v })} />
          <ImageField label="Cover image" value={f.cover} onChange={(v) => setF({ ...f, cover: v })} />
        </div>
        <div>
          <div className="label">Opening hours</div>
          <div className="space-y-1.5">{f.openingHours.map((h, i) => (
            <div key={i} className="flex items-center gap-2 text-sm"><span className="w-10 font-semibold">{DAYS[h.day]}</span>
              <input type="time" className="input !w-28 !py-1.5" disabled={h.closed} value={h.open} onChange={(e) => setHour(i, 'open', e.target.value)} />–
              <input type="time" className="input !w-28 !py-1.5" disabled={h.closed} value={h.close} onChange={(e) => setHour(i, 'close', e.target.value)} />
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={!!h.closed} onChange={(e) => setHour(i, 'closed', e.target.checked)} />Closed</label></div>))}</div>
          <p className="mt-1 text-xs text-ink-500">Times use West Africa Time (Lagos).</p>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.acceptingOrders} onChange={(e) => setF({ ...f, acceptingOrders: e.target.checked })} /> Currently accepting orders</label>
        <button className="btn-primary">Save changes</button>
      </form>

      <NotifyBanner />

      <div className="card space-y-3 p-6">
        <h3 className="font-bold">Page link</h3>
        <div className="flex flex-col gap-2 sm:flex-row"><div className="flex flex-1 items-center overflow-hidden rounded-2xl border border-ink-300 bg-white text-sm"><span className="bg-mint-100 px-3 py-2.5 text-ink-500">{import.meta.env.VITE_PLATFORM_DOMAIN || location.host}/</span><input className="flex-1 px-2 outline-none" value={slug} onChange={(e) => setSlug(e.target.value)} /></div><button className="btn-ghost" onClick={saveSlug}>Update link</button></div>
        <p className="text-xs text-ink-500">Changing your link breaks old links and printed QR codes. Choose carefully.</p>
      </div>

      <CustomDomain isPro={data.isPro} />
    </div>
  );
}
