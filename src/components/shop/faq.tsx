import { Plus } from "lucide-react"

const FAQS = [
  { q: "How do I buy a painting?", a: "Add the work to your cart and send an order request with your shipping details. The artist confirms availability and shares payment instructions by email or phone. You can also email the artist directly from any artwork page." },
  { q: "Are the paintings originals?", a: "Yes. Each listed work is an original, one-of-a-kind piece unless stated otherwise." },
  { q: "How is the artwork shipped?", a: "Works are carefully packed and shipped insured. Shipping cost and timelines are confirmed when the artist replies to your request." },
  { q: "What payment methods are accepted?", a: "Payment details are shared after your request is confirmed. Online payment will be enabled here once available." },
  { q: "Can I return an artwork?", a: "Please contact the artist within 7 days of delivery if there is any damage or issue. Return terms are confirmed on a per-order basis." },
]

export function Faq() {
  return (
    <div>
      {FAQS.map((f) => (
        <details key={f.q} className="group border-t border-[#e5e5e5] hover:bg-[#f9fafb]">
          <summary className="flex items-center justify-between px-6 py-5 text-sm font-medium">
            {f.q}
            <Plus size={20} className="plus" />
          </summary>
          <p className="px-6 pb-6 text-sm leading-relaxed text-[#525252]">{f.a}</p>
        </details>
      ))}
    </div>
  )
}
