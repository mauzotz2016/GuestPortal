import Link from 'next/link'
import { currentProfile } from '@/lib/supabase/server'
import RegisterForm from '@/components/RegisterForm'
import LogoutButton from '@/components/LogoutButton'
import RowActions from '@/components/RowActions'

const BRANCHES = ['Indira Gandhi', 'Chikongola', 'Makunganya']
const fmt = iso => new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Dar_es_Salaam' })
const d = s => s.split('-').reverse().join('.')

export default async function Home({ searchParams }) {
  const { sb, profile } = await currentProfile()
  if (!profile) return <main><div className="card login"><p>Your account has no profile. Please contact the Admin.</p><LogoutButton /></div></main>
  const admin = profile.role === 'admin'
  const sp = await searchParams
  const year = new Date().getFullYear()
  const from = sp.from || `${year}-01-01`, to = sp.to || `${year}-12-31`
  const branch = admin ? (sp.branch || '') : profile.branch
  const q = (sp.q || '').trim()

  const range = qb => {
    qb = qb.gte('registered_at', `${from}T00:00:00+03:00`).lte('registered_at', `${to}T23:59:59.999+03:00`)
    if (branch) qb = qb.eq('branch', branch)
    if (q) qb = qb.ilike('full_name', `%${q.replace(/[%,]/g, '')}%`)
    return qb
  }
  const { data: rows, count } = await range(sb.from('guests').select('*', { count: 'exact' })).order('registered_at', { ascending: false }).limit(200)

  let perBranch = []
  if (admin) {
    perBranch = await Promise.all(BRANCHES.map(async b => {
      const { count: c } = await sb.from('guests').select('*', { count: 'exact', head: true })
        .eq('branch', b).gte('registered_at', `${from}T00:00:00+03:00`).lte('registered_at', `${to}T23:59:59.999+03:00`)
      return [b, c ?? 0]
    }))
  }
  const exportUrl = `/api/export?from=${from}&to=${to}${branch ? `&branch=${encodeURIComponent(branch)}` : ''}`

  return (<>
    <header>
      <div><h1>Tiffany Guest Registration Portal</h1><small>{profile.full_name}{profile.branch ? ` · ${profile.branch}` : ' · Admin'}</small></div>
      <nav>{admin && <Link href="/admin/users">Users</Link>}<LogoutButton /></nav>
    </header>
    <main>
      {admin && <div className="grid" style={{ marginBottom: 16 }}>
        <div className="card stat"><b>{perBranch.reduce((a, [, c]) => a + c, 0)}</b><span>Total guests (period)</span></div>
        {perBranch.map(([b, c]) => <div className="card stat" key={b}><b>{c}</b><span>{b}</span></div>)}
      </div>}
      {!admin && <RegisterForm branch={profile.branch} />}
      <div className="card">
        <h2>{admin ? 'Guests — All Branches' : `${profile.branch} Guests`}</h2>
        <form className="row" style={{ marginBottom: 12 }}>
          <div><label>From</label><input type="date" name="from" defaultValue={from} /></div>
          <div><label>To</label><input type="date" name="to" defaultValue={to} /></div>
          {admin && <div><label>Branch</label><select name="branch" defaultValue={branch}><option value="">All</option>{BRANCHES.map(b => <option key={b}>{b}</option>)}</select></div>}
          <div><label>Search name</label><input name="q" defaultValue={q} /></div>
          <div style={{ flex: 0 }}><button>Filter</button></div>
          {admin && <div style={{ flex: 0 }}><a className="btn" href={exportUrl}>Download PDF</a></div>}
        </form>
        <p className="msg">Total: {count ?? 0} {count > 200 && '(showing latest 200; the PDF contains all)'}</p>
        <div className="wrap"><table>
          <thead><tr><th>Registration Date</th><th>Full Name</th><th>Country</th><th>Check-in</th><th>Check-out</th><th>Branch</th><th>User</th>{admin && <th>Actions</th>}</tr></thead>
          <tbody>{(rows || []).map(g => <tr key={g.id}><td>{fmt(g.registered_at)}</td><td>{g.full_name}</td><td>{g.country}</td><td>{d(g.check_in)}</td><td>{d(g.check_out)}</td><td>{g.branch}</td><td>{g.user_name}</td>{admin && <td style={{ whiteSpace: 'nowrap' }}><RowActions g={g} /></td>}</tr>)}
            {!rows?.length && <tr><td colSpan={admin ? 8 : 7}>No records found.</td></tr>}</tbody>
        </table></div>
      </div>
    </main>
  </>)
}
