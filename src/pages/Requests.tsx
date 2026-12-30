import { ArrowLeft, ClipboardList, Mail } from 'lucide-react'
import './requests.css'
import ContactForm from '../components/ContactForm'

export default function RequestsPage({ admin = false }: { admin: boolean }) {
  return <div className="requests-app">
    <div className="nav-wrap request-nav"><header className="nav container">
      <a className="brand" href="#discover"><img src="/assets/sce-seal.png" alt="" /><span><strong>SCE Digital Library</strong><small>Supaul College of Engineering</small></span></a>
      <div className="nav-actions"><a href="#/contact">Contact</a></div>
    </header></div>
    <section className="explorer-banner"><div className="container">
      <a className="explorer-back" href="#discover"><ArrowLeft size={15} /> Back to library</a>
      <div className="kicker"><span /> SCE LIBRARY SUPPORT</div>
      <h1>{admin ? 'Request management' : 'Contact the library'}</h1>
      <p>Student request services</p>
    </div></section>
    <main className="container request-content">
      {admin ? <section className="request-form-panel" role="status">
        <div className="request-aside-icon">{admin ? <ClipboardList size={24} /> : <Mail size={24} />}</div>
        <h2>{admin ? 'Request dashboard unavailable' : 'Online submissions unavailable'}</h2>
        <p>The live student request service has not been connected. No information can be submitted or stored from this page.</p>
        <a className="catalog-detail-link" href="#discover">Return to the library <ArrowLeft size={16} /></a>
      </section> : <ContactForm />}
    </main>
  </div>
}

