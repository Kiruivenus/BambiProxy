"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { updateProfile } from "@/app/dashboard/settings/actions"
import { Loader2 } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50, "Name must be less than 50 characters"),
})

type ProfileFormValues = z.infer<typeof profileSchema>

interface SettingsProfileFormProps {
  user: {
    email: string
    name: string
  }
}

export function SettingsProfileForm({ user }: SettingsProfileFormProps) {
  const { toast } = useToast()
  const [isPending, setIsPending] = useState(false)

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name || "",
    },
  })

  async function onSubmit(data: ProfileFormValues) {
    setIsPending(true)
    try {
      const result = await updateProfile(data)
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
    <div className="bg-white dark:bg-[#141519] rounded-2xl border border-slate-200 dark:border-[#22252C] p-4 sm:p-5">
      <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-[#22252C] pb-3 mb-4">
        Personal Information
      </h2>
      
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5 max-w-xl">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            Email Address
          </Label>
          <Input
            id="email"
            type="email"
            value={user.email}
            disabled
            className="bg-slate-50 dark:bg-[#181A20] text-slate-500 dark:text-zinc-400 cursor-not-allowed w-full h-9 sm:h-10 rounded-xl border border-slate-200 dark:border-[#262934] px-3.5 text-xs font-medium"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            Full Name
          </Label>
          <Input
            id="name"
            {...form.register("name")}
            className="w-full h-9 sm:h-10 bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-xs text-slate-900 dark:text-white font-medium focus:ring-1 focus:ring-blue-500"
          />
          {form.formState.errors.name && (
            <p className="text-xs text-destructive font-medium">{form.formState.errors.name.message}</p>
          )}
        </div>

        <div className="pt-1">
          <Button 
            type="submit" 
            disabled={isPending}
            className="bg-[#245BDB] hover:bg-[#1677FF] text-white font-bold text-xs px-4 h-8 sm:h-9 rounded-xl transition-all cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                Saving...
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
