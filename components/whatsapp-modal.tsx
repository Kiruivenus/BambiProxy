"use client"

import { ConnectWithBambiModal } from "./connect-with-bambi-modal"
import type { CommunityLinks } from "./connect-with-bambi-cards"

interface WhatsappModalProps {
  show?: boolean
  dailyLimit?: number
  whatsappUrl?: string
  links?: CommunityLinks
}

export function WhatsappModal({ show = false, dailyLimit = 1, whatsappUrl = "", links }: WhatsappModalProps) {
  const mergedLinks: CommunityLinks = {
    whatsapp: whatsappUrl || links?.whatsapp,
    telegram: links?.telegram,
    facebook: links?.facebook,
    instagram: links?.instagram,
  }

  return <ConnectWithBambiModal show={show} dailyLimit={dailyLimit} links={mergedLinks} />
}
