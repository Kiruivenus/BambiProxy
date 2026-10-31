"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowRight, CheckCircle, CreditCard, Download, Lock, Mail, Zap, ShoppingCart } from 'lucide-react'
import Link from 'next/link'

interface GettingStartedContentProps {
  user?: { email: string; name: string; role: string } | null
  isEmbedded?: boolean
}

export function GettingStartedContent({ user, isEmbedded = false }: GettingStartedContentProps) {
  const steps = [
    {
      number: 1,
      title: 'Create Your Account',
      description: 'Sign up for a free Bambi Proxy account to get started.',
      icon: Lock,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
      action: user ? null : { text: 'Register Now', href: '/register' },
      completed: !!user,
    },
    {
      number: 2,
      title: 'Top Up Your Balance',
      description: 'Add funds to your account using M-Pesa to purchase proxies and emails.',
      icon: CreditCard,
      color: 'text-green-500',
      bg: 'bg-green-500/10',
      action: user ? { text: 'Top Up', href: '/topup' } : null,
    },
    {
      number: 3,
      title: 'Purchase Proxies',
      description: 'Browse available proxy locations from around the world and purchase daily access.',
      icon: Download,
      color: 'text-purple-500',
      bg: 'bg-purple-500/10',
      action: user ? { text: 'Browse Proxies', href: '/buy' } : null,
    },
    {
      number: 4,
      title: 'Use Your Proxies',
      description: 'Access your purchased proxies from the dashboard and integrate them into your applications.',
      icon: Zap,
      color: 'text-yellow-500',
      bg: 'bg-yellow-500/10',
      action: user ? { text: 'View Dashboard', href: '/dashboard' } : null,
    },
    {
      number: 5,
      title: 'Purchase Emails',
      description: 'Buy quality email accounts from various domains for your business needs.',
      icon: Mail,
      color: 'text-red-500',
      bg: 'bg-red-500/10',
      action: user ? { text: 'Buy Emails', href: '/buy-emails' } : null,
    },
    {
      number: 6,
      title: 'Configure & Send',
      description: 'Set up SMTP configuration to start sending emails from your applications.',
      icon: ShoppingCart,
      color: 'text-indigo-500',
      bg: 'bg-indigo-500/10',
      action: { text: 'View SMTP Guide', href: '/guides/smtp-setup' },
    },
  ]

  const faqs = [
    {
      q: 'What payment methods do you accept?',
      a: 'We currently accept M-Pesa for payment. More payment methods will be added soon.',
    },
    {
      q: 'How long are the proxies valid for?',
      a: 'Proxies are sold on a daily basis. Once purchased, they remain active until the expiry time shown in your dashboard.',
    },
    {
      q: 'Can I purchase proxies from multiple countries?',
      a: 'Yes! We have proxies available from various countries. You can purchase from different locations and use them simultaneously.',
    },
    {
      q: 'How do I use my purchased proxies?',
      a: 'After purchasing a proxy, you can find the IP, port, username, and password in your dashboard. Use these credentials to configure your application.',
    },
    {
      q: 'Can I resell your proxies or emails?',
      a: 'No, reselling is not permitted. Our proxies and emails are for your personal or business use only.',
    },
    {
      q: 'What if I have technical issues?',
      a: 'Contact our support team via WhatsApp or Telegram for immediate assistance. We\'re here to help 24/7.',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Quick Start Steps */}
      <div className="space-y-4">
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white">Quick Start Guide</h2>
        <div className="grid gap-3">
          {steps.map((step, index) => {
            const Icon = step.icon
            return (
              <Card key={index} className={`rounded-2xl border transition-all ${step.completed ? 'border-emerald-500/30 bg-emerald-500/5 dark:bg-[#141519]' : 'border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519]'}`}>
                <CardContent className="p-4 sm:p-5">
                  <div className="flex gap-4 items-center">
                    <div className="flex-shrink-0">
                      <div className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl ${step.bg}`}>
                        {step.completed ? (
                          <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-500" />
                        ) : (
                          <span className="text-sm font-bold text-[#245BDB] dark:text-[#3B82F6]">{step.number}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{step.title}</h3>
                        {step.completed && (
                          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            Completed
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">{step.description}</p>
                      {step.action && (
                        <Button asChild className="mt-2.5 h-8 px-3 rounded-lg text-xs font-bold" variant={step.completed ? 'default' : 'outline'}>
                          <Link href={step.action.href} className="inline-flex items-center gap-1.5">
                            {step.action.text}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Key Features */}
      <div className="space-y-4">
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white">Why Choose Bambi Proxy?</h2>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {[
            {
              title: 'Affordable Pricing',
              description: 'Competitive rates for daily proxy access from multiple countries',
              icon: CreditCard,
            },
            {
              title: 'Quality Emails',
              description: 'Premium email accounts from various domains ready to use',
              icon: Mail,
            },
            {
              title: 'Easy Integration',
              description: 'Simple SMTP setup guides and comprehensive documentation',
              icon: Zap,
            },
            {
              title: 'Secure Payments',
              description: 'Safe and easy M-Pesa integration for your transactions',
              icon: Lock,
            },
            {
              title: '24/7 Support',
              description: 'Get help from our support team anytime via WhatsApp or Telegram',
              icon: Download,
            },
            {
              title: 'Instant Activation',
              description: 'Start using your proxies and emails immediately after purchase',
              icon: Zap,
            },
          ].map((feature, index) => {
            const Icon = feature.icon
            return (
              <Card key={index} className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] rounded-2xl shadow-sm">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-[#245BDB] dark:text-blue-400">
                      <Icon className="h-4 w-4" />
                    </div>
                    <CardTitle className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{feature.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* How It Works */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-5 sm:p-6 shadow-sm space-y-4">
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white">How It Works</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#245BDB] text-white text-xs font-bold">
              1
            </div>
            <h3 className="mt-2.5 font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Sign Up</h3>
            <p className="mt-1 text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
              Create your free account in minutes with just an email and password.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#245BDB] text-white text-xs font-bold">
              2
            </div>
            <h3 className="mt-2.5 font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Add Funds</h3>
            <p className="mt-1 text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
              Top up your balance using M-Pesa or Litecoin for quick and secure payments.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#22252C]">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#245BDB] text-white text-xs font-bold">
              3
            </div>
            <h3 className="mt-2.5 font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Purchase & Use</h3>
            <p className="mt-1 text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">
              Browse our catalog and start using proxies and emails instantly.
            </p>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="space-y-4">
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white">Frequently Asked Questions</h2>
        <div className="grid gap-2.5">
          {faqs.map((faq, index) => (
            <Card key={index} className="bg-white dark:bg-[#141519] border-slate-200 dark:border-[#22252C] rounded-2xl shadow-sm">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{faq.q}</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[#9CA3AF] leading-relaxed">{faq.a}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#22252C] bg-white dark:bg-[#141519] p-6 text-center space-y-2 shadow-sm">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white uppercase tracking-tight">Ready to Get Started?</h2>
        <p className="text-xs text-slate-600 dark:text-[#9CA3AF]">Join thousands of businesses and engineers using Bambi Proxy</p>
        {user ? (
          <Button asChild size="sm" className="mt-3 h-8 sm:h-9 px-4 rounded-xl text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white cursor-pointer shadow-sm">
            <Link href="/buy">Start Shopping</Link>
          </Button>
        ) : (
          <Button asChild size="sm" className="mt-3 h-8 sm:h-9 px-4 rounded-xl text-xs font-bold bg-[#245BDB] hover:bg-[#1677FF] text-white cursor-pointer shadow-sm">
            <Link href="/register">Create Free Account</Link>
          </Button>
        )}
      </div>
    </div>
  )
}
