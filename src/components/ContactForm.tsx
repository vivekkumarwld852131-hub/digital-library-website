import { useRef, useState, type FormEvent } from 'react'
import { Mail, Send } from 'lucide-react'
import { supabase } from '../lib/supabase'
import './contact-form.css'

const queryTypes = [
  'Book Availability Inquiry', 'Book Return Appointment', 'Book Reservation',
  'Request a New Book', 'Digital Resources', 'General Query', 'Technical Support', 'Feedback and Suggestions'
] as const
type FormValues = {
  full_name: string; roll_number: string; registration_number: string;
  email: string; query_type: string; message: string
}
const blank = (): FormValues => ({ full_name: '', roll_number: '', registration_number: '', email: '', query_type: '', message: '' })

export default function ContactForm() {
  const [values, setValues] = useState<FormValues>(blank)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const submitting = useRef(false)
  const field = (name: keyof FormValues, value: string) => setValues(s => ({ ...s, [name]: value }))
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting.current) return
    setFeedback(null)
    const data = {
      full_name: values.full_name.trim(), roll_number: values.roll_number.trim(),
      registration_number: values.registration_number.trim(), email: values.email.trim(),
      query_type: values.query_type, message: values.message.trim()
    }
    if (Object.values(data).some(value => !value) || !queryTypes.some(type => type === data.query_type)) {
      setFeedback({ kind: 'error', text: 'Please complete all required fields.' }); return
    }
    if (data.full_name.length < 2 || data.full_name.length > 100 || data.roll_number.length > 30 ||
      data.registration_number.length > 50 || data.message.length < 5 || data.message.length > 3000) {
      setFeedback({ kind: 'error', text: 'Use 2–100 characters for the name, up to 30 for the roll number, up to 50 for the registration number and 5–3000 for the message.' }); return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      setFeedback({ kind: 'error', text: 'Please enter a valid email address.' }); return
    }
    if (!supabase) {
      setFeedback({ kind: 'error', text: 'The contact service is not configured. Please email the library directly.' }); return
    }
    submitting.current = true; setBusy(true)
    try {
      const { error } = await supabase.from('contact_messages').insert(data)
      if (error) {
        setFeedback({ kind: 'error', text: 'Submission failed (' + (error.code || 'Supabase') + '): ' + error.message })
        return
      }
      setValues(blank())
      setFeedback({ kind: 'success', text: 'Your message has been submitted successfully.' })
    } catch {
      setFeedback({ kind: 'error', text: 'Unable to reach the library service. Please try again.' })
    } finally {
      submitting.current = false; setBusy(false)
    }
  }
  return <form className="contact-form" onSubmit={submit}>
    <div className="contact-form-heading"><span><Mail size={20} /></span><div><h3>Contact Us</h3><p>Send your query to the library team.</p></div></div>
    <div className="contact-form-grid">
      <label>Full Name<input required minLength={2} maxLength={100} autoComplete="name" value={values.full_name} onChange={e => field('full_name', e.target.value)} /></label>
      <label>College Roll Number<input required maxLength={30} value={values.roll_number} onChange={e => field('roll_number', e.target.value)} /></label>
      <label>Registration Number<input required maxLength={50} value={values.registration_number} onChange={e => field('registration_number', e.target.value)} /></label>
      <label>Email Address<input required type="email" maxLength={254} autoComplete="email" value={values.email} onChange={e => field('email', e.target.value)} /></label>
      <label className="contact-full">Query Type<select required value={values.query_type} onChange={e => field('query_type', e.target.value)}>
        <option value="">Select a query type</option>{queryTypes.map(type => <option key={type} value={type}>{type}</option>)}
      </select></label>
      <label className="contact-full">Message<textarea required minLength={5} maxLength={3000} rows={5} value={values.message} onChange={e => field('message', e.target.value)} /></label>
    </div>
    {feedback && <p className={'contact-feedback '+feedback.kind} role={feedback.kind === 'error' ? 'alert' : 'status'}>{feedback.text}</p>}
    <button className="primary-button" type="submit" disabled={busy}><Send size={17} /> {busy ? 'Submitting…' : 'Submit message'}</button>
  </form>
}
