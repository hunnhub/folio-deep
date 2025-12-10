"use client"

import type React from "react"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Send, Loader2 } from "lucide-react"

export default function ContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    // Simulate form submission
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Reset form
    setFormData({ name: "", email: "", subject: "", message: "" })
    setIsSubmitting(false)

    // In a real app, you would send the data to your backend
    alert("Message sent successfully!")
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  return (
    <Card className="border-4 border-black dark:border-white rounded-xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] bg-white dark:bg-gray-800 hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500 animate-slide-in-right">
      <h3 className="text-2xl font-bold mb-6 dark:text-white">Send Message</h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="animate-slide-in-left" style={{ animationDelay: "100ms" }}>
            <Label htmlFor="name" className="font-bold mb-2 block dark:text-white">
              Name
            </Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="border-2 border-black dark:border-white rounded-xl focus:ring-2 focus:ring-orange-500 transition-all duration-300 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="animate-slide-in-right" style={{ animationDelay: "200ms" }}>
            <Label htmlFor="email" className="font-bold mb-2 block dark:text-white">
              Email
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className="border-2 border-black dark:border-white rounded-xl focus:ring-2 focus:ring-orange-500 transition-all duration-300 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
        </div>

        <div className="animate-slide-in-left" style={{ animationDelay: "300ms" }}>
          <Label htmlFor="subject" className="font-bold mb-2 block dark:text-white">
            Subject
          </Label>
          <Input
            id="subject"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            className="border-2 border-black dark:border-white rounded-xl focus:ring-2 focus:ring-orange-500 transition-all duration-300 dark:bg-gray-700 dark:text-white"
            required
          />
        </div>

        <div className="animate-slide-in-right" style={{ animationDelay: "400ms" }}>
          <Label htmlFor="message" className="font-bold mb-2 block dark:text-white">
            Message
          </Label>
          <Textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            className="min-h-[120px] border-2 border-black dark:border-white rounded-xl focus:ring-2 focus:ring-orange-500 transition-all duration-300 dark:bg-gray-700 dark:text-white"
            required
          />
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-black hover:bg-black/80 text-white rounded-xl border-2 border-black font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] py-3 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[-2px] transition-all duration-300 animate-pulse-scale"
          style={{ animationDelay: "500ms" }}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 mr-2" />
              Send Message
            </>
          )}
        </Button>
      </form>
    </Card>
  )
}
