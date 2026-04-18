import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(req: NextRequest) {
  const { action, domain, domainId } = await req.json()

  if (action === 'add') {
    try {
      const data = await resend.domains.create({ name: domain })
      return NextResponse.json({ success: true, domain: data })
    } catch (error: any) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
  }

  if (action === 'verify') {
    try {
      await resend.domains.verify(domainId)
      return NextResponse.json({ success: true })
    } catch (error: any) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
  }

  if (action === 'check') {
    try {
      const data = await resend.domains.get(domainId)
      return NextResponse.json({ success: true, domain: data })
    } catch (error: any) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
  }

  return NextResponse.json({ error: 'Action invalide' }, { status: 400 })
}