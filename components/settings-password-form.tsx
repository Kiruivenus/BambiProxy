"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { changePassword } from "@/app/dashboard/settings/actions"
import { Loader2 } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
})

type PasswordFormValues = z.infer<typeof passwordSchema>

export function SettingsPasswordForm() {
  const { toast } = useToast()
  const [isPending, setIsPending] = useState(false)

  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  })

  async function onSubmit(data: PasswordFormValues) {
    setIsPending(true)
    try {
      const result = await changePassword(data)
      if (result.success) {
        toast({
          title: "Success",
          description: result.message,
        })
        form.reset()
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: result.error,
        })
      }
    } catch (error) {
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
        Security &amp; Password
      </h2>
      
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5 max-w-xl">
        <div className="space-y-1.5">
          <Label htmlFor="currentPassword" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            Current Password
          </Label>
          <Input
            id="currentPassword"
            type="password"
            {...form.register("currentPassword")}
            className="w-full h-9 sm:h-10 bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-xs text-slate-900 dark:text-white font-medium focus:ring-1 focus:ring-blue-500"
          />
          {form.formState.errors.currentPassword && (
            <p className="text-xs text-destructive font-medium">{form.formState.errors.currentPassword.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="newPassword" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            New Password
          </Label>
          <Input
            id="newPassword"
            type="password"
            {...form.register("newPassword")}
            className="w-full h-9 sm:h-10 bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-xs text-slate-900 dark:text-white font-medium focus:ring-1 focus:ring-blue-500"
          />
          {form.formState.errors.newPassword && (
            <p className="text-xs text-destructive font-medium">{form.formState.errors.newPassword.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            Confirm New Password
          </Label>
          <Input
            id="confirmPassword"
            type="password"
            {...form.register("confirmPassword")}
            className="w-full h-9 sm:h-10 bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#262934] rounded-xl px-3.5 text-xs text-slate-900 dark:text-white font-medium focus:ring-1 focus:ring-blue-500"
          />
          {form.formState.errors.confirmPassword && (
            <p className="text-xs text-destructive font-medium">{form.formState.errors.confirmPassword.message}</p>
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
                Updating...
              </>
            ) : (
              "Update Password"
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
