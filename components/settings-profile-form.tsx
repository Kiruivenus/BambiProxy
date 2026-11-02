"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { updateProfile } from "@/app/dashboard/settings/actions"
import { Loader2, User, Mail, Lock, Phone, Globe } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

const COUNTRIES = [
  "Kenya",
  "United States",
  "United Kingdom",
  "Canada",
  "Germany",
  "France",
  "Netherlands",
  "South Africa",
  "Nigeria",
  "Ghana",
  "Uganda",
  "Tanzania",
  "Rwanda",
  "India",
  "Australia",
  "United Arab Emirates",
  "Brazil",
  "China",
  "Japan",
  "Singapore",
  "Other",
]

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50, "Name must be less than 50 characters"),
  phone: z.string().max(40, "Phone number is too long").optional(),
  country: z.string().max(80, "Country name is too long").optional(),
})

type ProfileFormValues = z.infer<typeof profileSchema>

interface SettingsProfileFormProps {
  user: {
    email: string
    name: string
    phone?: string
    country?: string
  }
}

export function SettingsProfileForm({ user }: SettingsProfileFormProps) {
  const { toast } = useToast()
  const [isPending, setIsPending] = useState(false)

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name || "",
      phone: user.phone || "",
      country: user.country || "Kenya",
    },
  })

  async function onSubmit(data: ProfileFormValues) {
    setIsPending(true)
    try {
      const result = await updateProfile({
        name: data.name,
        phone: data.phone || "",
        country: data.country || "",
      })
      if (result.success) {
        toast({
          title: "Profile Updated",
          description: result.message,
        })
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: result.error,
        })
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Something went wrong.",
      })
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="bg-white dark:bg-black rounded-2xl border border-slate-200 dark:border-[#22252C] p-4 sm:p-6 transition-all shadow-xs">
      <div className="border-b border-slate-100 dark:border-[#22252C] pb-3.5 mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <User className="h-4 w-4 text-[#2E90FA]" />
            <span>Personal Information</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#8E95A2] mt-0.5">
            Update your public profile display name, phone number, and account details.
          </p>
        </div>
      </div>
      
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Email Address (Read-only) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="email" className="text-xs font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                Email Address
              </Label>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1">
                <Lock className="h-2.5 w-2.5" />
                Primary ID
              </span>
            </div>
            <Input
              id="email"
              type="email"
              value={user.email}
              disabled
              className="bg-slate-50/70 dark:bg-black text-slate-600 dark:text-zinc-400 cursor-not-allowed w-full h-10 sm:h-11 rounded-xl border border-slate-200 dark:border-[#262934] px-3.5 text-xs sm:text-sm font-medium"
            />
          </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-slate-400" />
              Full Name
            </Label>
            <Input
              id="name"
              {...form.register("name")}
              placeholder="e.g. John Doe"
              className="w-full h-10 sm:h-11 bg-white dark:bg-black border border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-xs sm:text-sm text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500/20"
            />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive font-medium">{form.formState.errors.name.message}</p>
            )}
          </div>

          {/* Phone Number */}
          <div className="space-y-1.5">
            <Label htmlFor="phone" className="text-xs font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              Phone Number
            </Label>
            <Input
              id="phone"
              {...form.register("phone")}
              placeholder="e.g. +254 712 345 678"
              className="w-full h-10 sm:h-11 bg-white dark:bg-black border border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-xs sm:text-sm text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500/20"
            />
            {form.formState.errors.phone && (
              <p className="text-xs text-destructive font-medium">{form.formState.errors.phone.message}</p>
            )}
          </div>

          {/* Country */}
          <div className="space-y-1.5">
            <Label htmlFor="country" className="text-xs font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-slate-400" />
              Country
            </Label>
            <select
              id="country"
              {...form.register("country")}
              className="w-full h-10 sm:h-11 bg-white dark:bg-black border border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-xs sm:text-sm text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              {COUNTRIES.map((c) => (
                <option key={c} value={c} className="bg-white dark:bg-zinc-950 text-slate-900 dark:text-white">
                  {c}
                </option>
              ))}
            </select>
            {form.formState.errors.country && (
              <p className="text-xs text-destructive font-medium">{form.formState.errors.country.message}</p>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button 
            type="submit" 
            disabled={isPending}
            className="w-full sm:w-auto bg-[#245BDB] hover:bg-[#1D74F2] text-white font-bold text-xs sm:text-sm px-5 h-10 rounded-xl transition-all shadow-sm shadow-blue-500/20 cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving Changes...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
