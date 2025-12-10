"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, Building, Calendar, TrendingUp } from "lucide-react"

interface Experience {
  title: string
  company: string
  period: string
  description: string
  achievements: string[]
}

interface ExperienceCardProps {
  experience: Experience
  index: number
}

export default function ExperienceCard({ experience, index }: ExperienceCardProps) {
  const isEven = index % 2 === 0

  return (
    <div className={`flex items-center gap-8 ${isEven ? "flex-row" : "flex-row-reverse"} relative`}>
      {/* Timeline connector */}
      <div className="hidden lg:block absolute left-1/2 transform -translate-x-1/2 w-1 h-full bg-gradient-to-b from-orange-500 to-red-500 rounded-full"></div>

      {/* Timeline dot */}
      <div className="hidden lg:block absolute left-1/2 top-8 transform -translate-x-1/2 w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-full border-4 border-white dark:border-gray-900 shadow-lg z-10 animate-pulse-scale">
        <div className="w-full h-full rounded-full bg-white/30 animate-ping"></div>
      </div>

      {/* Content Card */}
      <div className="lg:w-5/12 w-full">
        <Card
          className={`border-4 border-black dark:border-white rounded-2xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] bg-white dark:bg-gray-800 hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500 animate-slide-in-left group relative overflow-hidden ${
            isEven ? "hover:rotate-1" : "hover:-rotate-1"
          }`}
          style={{ animationDelay: `${index * 200}ms` }}
        >
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-200/20 to-red-200/20 dark:from-orange-900/20 dark:to-red-900/20 rounded-full transform translate-x-16 -translate-y-16"></div>

          <div className="relative z-10">
            {/* Header with icons */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                  <Building className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-black group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors duration-300 dark:text-white">
                    {experience.title}
                  </h3>
                  <h4 className="text-lg font-bold text-orange-600 dark:text-orange-400">{experience.company}</h4>
                </div>
              </div>

              <Badge className="bg-black text-white border-2 border-black rounded-xl font-bold flex items-center gap-1 animate-pulse-scale">
                <Calendar className="h-3 w-3" />
                {experience.period}
              </Badge>
            </div>

            <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed text-sm">{experience.description}</p>

            {/* Achievements with unique styling */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-4 w-4 text-green-500" />
                <h5 className="font-black text-sm uppercase tracking-wide dark:text-white">Key Achievements</h5>
              </div>

              {experience.achievements.map((achievement, achievementIndex) => (
                <div
                  key={achievementIndex}
                  className={`flex items-start gap-3 p-3 bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 rounded-xl border-2 border-green-200 dark:border-green-700 animate-slide-in-right transform hover:scale-105 transition-all duration-300`}
                  style={{ animationDelay: `${index * 200 + achievementIndex * 100}ms` }}
                >
                  <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="h-3 w-3 text-white" />
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">{achievement}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Visual Element - Different for each card */}
      <div className="hidden lg:block lg:w-5/12">
        <div className={`relative ${isEven ? "ml-8" : "mr-8"}`}>
          {index === 0 && (
            <div className="w-64 h-64 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full border-4 border-black dark:border-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] flex items-center justify-center animate-spin-slow">
              <div className="w-32 h-32 bg-white/20 rounded-full flex items-center justify-center">
                <Building className="h-16 w-16 text-white" />
              </div>
            </div>
          )}

          {index === 1 && (
            <div className="w-64 h-48 bg-gradient-to-br from-blue-500 to-teal-500 rounded-3xl border-4 border-black dark:border-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] transform rotate-12 hover:rotate-6 transition-transform duration-500 flex items-center justify-center">
              <div className="text-white text-6xl font-black opacity-20">02</div>
            </div>
          )}

          {index === 2 && (
            <div className="relative">
              <div className="w-56 h-56 bg-gradient-to-br from-green-500 to-yellow-500 transform rotate-45 border-4 border-black dark:border-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] animate-bounce-slow"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center transform -rotate-45">
                  <TrendingUp className="h-12 w-12 text-white" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
