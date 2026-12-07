'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { sbBrowser } from '@/lib/supabase/client'

export default function RowActions({ g }) {
  const router = useRouter()
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const [f, setF] = useState({ full_name: g.full_name, country: g.country, check_in: g.check_in, check_out: g.check_out })
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault(); setErr('')
    if (f.check_out < f.check_in) return setErr('Check-out date cannot be before check-in date.')
    setBusy(true)
    const { data, error } = await sbBrowser().from('guests').update({ ...f, full_name: f.full_name.trim(), country: f.country.trim() }).eq('id', g.id).select()
    setBusy(false)
    if (error || !data?.length) return setErr(error?.message || 'Update not allowed.')
    setOpen(false); router.refresh()
  }
  async function del() {
    if (!window.confirm(`Delete the registration of "${g.full_name}"? This cannot be undone (it will be kept in the audit log).`)) return
    const { data, error } = await sbBrowser().from('guests').delete().eq('id', g.id).select()
    if (error || !data?.length) return alert(error?.message || 'Delete not allowed.')
    router.refresh()
  }
  return (<>
    <button className="sec" style={{ padding: '4px 10px', marginRight: 6, color: 'inherit', borderColor: 'var(--bd)' }} onClick={() => setOpen(true)}>Edit</button>
    <button className="sec" style={{ padding: '4px 10px', color: 'var(--er)', borderColor: 'var(--bd)' }} onClick={del}>Delete</button>
    {open && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'grid', placeItems: 'center', zIndex: 50, padding: 12 }}>
      <form className="card" style={{ width: 420, maxWidth: '100%', margin: 0 }} onSubmit={save}>
        <h2>Edit Guest Record</h2>
        <label>Full Name</label><input value={f.full_name} onChange={set('full_name')} required />
        <label>Country of Origin</label><input value={f.country} onChange={set('country')} required />
        <label>Check-in Date</label><input type="date" value={f.check_in} onChange={set('check_in')} required />
        <label>Check-out Date</label><input type="date" value={f.check_out} onChange={set('check_out')} required />
        {err && <p className="msg er">{err}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          <button type="button" className="sec" style={{ color: 'inherit', borderColor: 'var(--bd)' }} onClick={() => setOpen(false)}>Cancel</button>
        </div>
      </form>
    </div>}
  </>)
}
