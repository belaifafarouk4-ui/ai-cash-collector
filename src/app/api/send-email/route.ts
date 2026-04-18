import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(req: NextRequest) {
  const { to, subject, message } = await req.json()

  const { data, error } = await resend.emails.send({
    from: 'AI Cash Collector <onboarding@resend.dev>',
    to: [to],
    subject: subject,
    text: message,
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  return NextResponse.json({ success: true, id: data?.id })
}