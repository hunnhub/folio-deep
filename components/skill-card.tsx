"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, Zap, Star, Code } from "lucide-react"

interface Skill {
  name: string
  level: number
  color: string
}

interface SkillCardProps {
  skill: Skill
  index: number
}

export default function SkillCard({ skill, index }: SkillCardProps) {
  const getExperienceLevel = (level: number) => {
    if (level >= 90) return { text: "Expert", color: "bg-gradient-to-r from-green-500 to-emerald-500", icon: Star }
    if (level >= 80) return { text: "Advanced", color: "bg-gradient-to-r from-blue-500 to-cyan-500", icon: Zap }
    if (level >= 70)
      return { text: "Intermediate", color: "bg-gradient-to-r from-yellow-500 to-orange-500", icon: Code }
    return { text: "Beginner", color: "bg-gradient-to-r from-gray-500 to-slate-500", icon: CheckCircle }
  }

  const experience = getExperienceLevel(skill.level)
  const IconComponent = experience.icon

  // Different card shapes based on index
  const getCardShape = (index: number) => {
    const shapes = [
      "rounded-3xl", // Rounded
      "rounded-none", // Square
      "rounded-tl-3xl rounded-br-3xl", // Diagonal corners
      "rounded-full", // Circle (for smaller content)
      "rounded-2xl", // Medium rounded
      "clip-path-hexagon", // Hexagon
    ]
    return shapes[index % shapes.length]
  }

  const getAnimation = (index: number) => {
    const animations = [
      "hover:rotate-12",
      "hover:-rotate-6",
      "hover:scale-110",
      "hover:skew-y-3",
      "hover:rotate-3",
      "hover:-rotate-12",
    ]
    return animations[index % animations.length]
  }

  return (
    <Card
      className={`border-4 border-black dark:border-white p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] bg-white dark:bg-gray-800 hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[10px_10px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500 animate-scale-in group cursor-pointer relative overflow-hidden ${getCardShape(index)} ${getAnimation(index)}`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className={`w-full h-full ${experience.color} transform rotate-45 scale-150`}></div>
      </div>

      {/* Floating decoration */}
      <div className="absolute -top-2 -right-2 w-6 h-6 bg-orange-400 rounded-full border-2 border-black dark:border-white animate-bounce"></div>

      <div className="relative z-10">
        {/* Icon and level indicator */}
        <div className="flex items-center justify-between mb-4">
          <div
            className={`w-12 h-12 ${experience.color} rounded-xl flex items-center justify-center border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] group-hover:animate-spin`}
          >
            <IconComponent className="h-6 w-6 text-white" />
          </div>

          {/* Skill level visualization */}
          <div className="flex flex-col items-end">
            <div className="flex gap-1 mb-1">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full border border-black dark:border-white ${
                    i < Math.floor(skill.level / 20)
                      ? experience.color.replace("bg-gradient-to-r", "bg-gradient-to-br")
                      : "bg-gray-200 dark:bg-gray-600"
                  } animate-pulse`}
                  style={{ animationDelay: `${i * 100}ms` }}
                />
              ))}
            </div>
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400">{skill.level}%</span>
          </div>
        </div>

        {/* Skill name */}
        <h3 className="font-black text-lg mb-3 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors duration-300 dark:text-white">
          {skill.name}
        </h3>

        {/* Experience badge with unique styling */}
        <Badge
          className={`${experience.color} text-white border-2 border-black dark:border-white rounded-full font-black text-xs px-4 py-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] transform group-hover:scale-110 transition-all duration-300`}
        >
          {experience.text}
        </Badge>

        {/* Progress bar with unique design */}
        <div className="mt-4">
          <div className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-full border-2 border-black dark:border-white overflow-hidden">
            <div
              className={`h-full ${experience.color} rounded-full transition-all duration-1000 ease-out animate-pulse`}
              style={{
                width: `${skill.level}%`,
                animationDelay: `${index * 100}ms`,
              }}
            />
          </div>
        </div>
      </div>
    </Card>
  )
}
