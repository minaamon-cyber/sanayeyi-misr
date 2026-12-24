import { useEffect, useState } from 'react'
import './App.css'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

function App() {
  const [stats, setStats] = useState(null)
  const [requests, setRequests] = useState([])
  const [craftsmen, setCraftsmen] = useState([])
  const [activeTab, setActiveTab] = useState('dashboard')
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState('')

  async function load() {
    const [statsRes, requestsRes, craftsmenRes] = await Promise.all([
      fetch(`${API}/api/dashboard`),
      fetch(`${API}/api/requests`),
      fetch(`${API}/api/craftsmen`),
    ])
    setStats(await statsRes.json())
    setRequests(await requestsRes.json())
    setCraftsmen(await craftsmenRes.json())
  }

  useEffect(() => { load() }, [])

  async function updateStatus(id, status) {
    await fetch(`${API}/api/requests/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setToast('تم تحديث حالة الطلب')
    load()
  }

  async function approveCraftsman(id, approved) {
    await fetch(`${API}/api/craftsmen/${id}/approval?approved=${approved}`, { method: 'PATCH' })
    setToast(approved ? 'تم اعتماد الصنايعي' : 'تم إيقاف الصنايعي')
    load()
  }

  async function assignRequest(requestId, craftsmanId) {
    await fetch(`${API}/api/requests/${requestId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ craftsman_id: Number(craftsmanId) }),
    })
    setToast('تم تعيين الصنايعي')
    load()
  }

  const filteredCraftsmen = craftsmen.filter((item) =>
    `${item.name} ${item.phone}`.includes(search)
  )

  return (
    <div className="app-shell" dir="rtl">
      <aside>
        <div className="brand"><span>ص</span><div><strong>صنايعي مصر</strong><small>لوحة الإدارة</small></div></div>
        <nav>
          <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setActiveTab('dashboard')}>الرئيسية</button>
          <button className={activeTab === 'requests' ? 'active' : ''} onClick={() => setActiveTab('requests')}>الطلبات <b>{requests.length}</b></button>
          <button className={activeTab === 'craftsmen' ? 'active' : ''} onClick={() => setActiveTab('craftsmen')}>الصنايعية <b>{craftsmen.length}</b></button>
        </nav>
      </aside>

      <main>
        <header>
          <div><small>مرحبًا بك</small><h1>{activeTab === 'dashboard' ? 'نظرة عامة' : activeTab === 'requests' ? 'إدارة الطلبات' : 'إدارة الصنايعية'}</h1></div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث بالاسم أو رقم الهاتف..." />
        </header>

        {toast && <div className="toast">{toast}<button onClick={() => setToast('')}>×</button></div>}

        {activeTab === 'dashboard' && stats && (
          <>
            <section className="stats">
              <article><span className="icon blue">ع</span><div><small>إجمالي الصنايعية</small><strong>{stats.craftsmen}</strong></div></article>
              <article><span className="icon green">ع</span><div><small>إجمالي العملاء</small><strong>{stats.customers}</strong></div></article>
              <article><span className="icon orange">م</span><div><small>مواعيد المعاينة</small><strong>{stats.appointments}</strong></div></article>
              <article><span className="icon red">ج</span><div><small>طلبات جديدة</small><strong>{stats.new_requests}</strong></div></article>
            </section>
            <section className="panel">
              <div className="panel-title"><h2>أحدث الطلبات</h2><button onClick={() => setActiveTab('requests')}>عرض الكل</button></div>
              <RequestTable requests={requests.slice(0, 8)} craftsmen={craftsmen} onStatus={updateStatus} onAssign={assignRequest} />
            </section>
          </>
        )}

        {activeTab === 'requests' && (
          <section className="panel">
            <div className="panel-title"><h2>جميع الطلبات</h2></div>
            <RequestTable requests={requests} craftsmen={craftsmen} onStatus={updateStatus} onAssign={assignRequest} />
          </section>
        )}

        {activeTab === 'craftsmen' && (
          <section className="panel">
            <div className="panel-title"><h2>الصنايعية المعتمدون والبانتون الاعتماد</h2></div>
            <div className="table-wrap"><table><thead><tr><th>الاسم</th><th>الهاتف</th><th>المهنة</th><th>المحافظة</th><th>المنطقة</th><th>الحالة</th><th>إجراء</th></tr></thead>
              <tbody>{filteredCraftsmen.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.name}</strong></td><td>{item.phone}</td><td>{item.profession}</td><td>{item.governorate}</td><td>{item.area}</td>
                  <td><span className={item.approved ? 'badge ok' : 'badge pending'}>{item.approved ? 'معتمد' : 'بانتظار الاعتماد'}</span></td>
                  <td><button className={item.approved ? 'stop' : 'approve'} onClick={() => approveCraftsman(item.id, !item.approved)}>{item.approved ? 'إيقاف' : 'اعتماد'}</button></td>
                </tr>
              ))}</tbody>
            </table></div>
          </section>
        )}
      </main>
    </div>
  )
}

function RequestTable({ requests, craftsmen, onStatus, onAssign }) {
  const statuses = ['جديد', 'قيد التواصل', 'تم التواصل', 'مؤكد للمعاينة', 'تمت المعاينة', 'قيد التنفيذ', 'مكتمل', 'ملغي']
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>رقم الطلب</th><th>العميل</th><th>المهنة</th><th>المحافظة</th><th>الحالة</th><th>التعيين</th></tr></thead>
        <tbody>
          {requests.length === 0 && <tr><td colSpan="6" className="empty">لا توجد طلبات حاليًا</td></tr>}
          {requests.map((request) => (
            <tr key={request.id}>
              <td><strong>{request.request_number}</strong></td>
              <td><strong>{request.customer_name}</strong><small>{request.customer_phone}</small></td>
              <td>{request.profession}</td><td>{request.governorate}</td>
              <td><select value={request.status} onChange={(e) => onStatus(request.id, e.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></td>
              <td><select value={request.craftsman_id || ''} onChange={(e) => e.target.value && onAssign(request.id, e.target.value)}>
                <option value="">اختر صنايعي</option>
                {craftsmen.filter((item) => item.approved).map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App
