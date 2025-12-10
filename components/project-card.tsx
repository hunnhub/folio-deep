"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Github, ExternalLink, Star, Eye } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useState } from "react"

interface Project {
  title: string
  description: string
  tech: string[]
  github: string
  live: string
  image: string
}

interface ProjectCardProps {
  project: Project
  index: number
}

export default function ProjectCard({ project, index }: ProjectCardProps) {
  const [isHovered, setIsHovered] = useState(false)

  // Different card styles based on index
  const getCardStyle = (index: number) => {
    const styles = [
      // Style 1: Diagonal cut
      "clip-path-diagonal",
      // Style 2: Hexagonal
      "clip-path-hexagon",
      // Style 3: Tilted
      "transform rotate-2",
      // Style 4: Rounded corners
      "rounded-3xl",
      // Style 5: Sharp angles
      "clip-path-sharp",
      // Style 6: Wave bottom
      "clip-path-wave",
    ]
    return styles[index % styles.length]
  }

  const getGradient = (index: number) => {
    const gradients = [
      "from-purple-500 via-pink-500 to-red-500",
      "from-blue-500 via-teal-500 to-green-500",
      "from-orange-500 via-red-500 to-pink-500",
      "from-green-500 via-blue-500 to-purple-500",
      "from-yellow-500 via-orange-500 to-red-500",
      "from-indigo-500 via-purple-500 to-pink-500",
    ]
    return gradients[index % gradients.length]
  }

  return (
    <div className="relative group">
      {/* Floating decorative elements */}
      <div className="absolute -top-2 -right-2 w-8 h-8 bg-orange-400 rounded-full border-2 border-black dark:border-white animate-bounce-slow z-10"></div>
      <div className="absolute -bottom-2 -left-2 w-6 h-6 bg-green-400 rotate-45 border-2 border-black dark:border-white animate-spin-slow z-10"></div>

      <Card
        className={`border-4 border-black dark:border-white overflow-hidden shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] bg-white dark:bg-gray-800 transition-all duration-700 hover:shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[20px_20px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-8px] hover:rotate-1 animate-scale-in ${getCardStyle(index)}`}
        style={{ animationDelay: `${index * 200}ms` }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Image section with unique overlay */}
        <div className={`relative h-56 bg-gradient-to-br ${getGradient(index)} overflow-hidden`}>
          <Image
            src={project.image || "/placeholder.svg"}
            alt={project.title}
            fill
            className={`object-cover transition-all duration-1000 ${
              isHovered ? "scale-125 rotate-3 blur-sm" : "scale-100 rotate-0"
            }`}
          />

          {/* Animated overlay pattern */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent transform -skew-x-12 animate-shimmer"></div>
          </div>

          {/* Floating stats */}
          <div className="absolute top-4 right-4 flex gap-2">
            <div className="bg-black/80 text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1">
              <Star className="h-3 w-3" />
              {Math.floor(Math.random() * 50) + 10}
            </div>
            <div className="bg-black/80 text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {Math.floor(Math.random() * 200) + 50}
            </div>
          </div>

          {/* Project number */}
          <div className="absolute bottom-4 left-4">
            <div className="w-12 h-12 bg-white/90 dark:bg-gray-800/90 rounded-full border-2 border-black dark:border-white flex items-center justify-center font-black text-lg">
              {String(index + 1).padStart(2, "0")}
            </div>
          </div>
        </div>

        {/* Content section */}
        <div className="p-6 relative">
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="w-full h-full bg-gradient-to-br from-orange-500 to-red-500 transform rotate-45 scale-150"></div>
          </div>

          <div className="relative z-10">
            <h3 className="text-xl font-black mb-3 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors duration-300 dark:text-white">
              {project.title}
            </h3>

            <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm leading-relaxed">{project.description}</p>

            {/* Tech stack with unique styling */}
            <div className="flex flex-wrap gap-2 mb-6">
              {project.tech.map((tech, techIndex) => (
                <Badge
                  key={tech}
                  className={`bg-gradient-to-r ${getGradient(techIndex)} text-white border-2 border-black dark:border-white rounded-full font-bold text-xs px-3 py-1 transform hover:scale-110 transition-all duration-300 animate-slide-in-right shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]`}
                  style={{ animationDelay: `${index * 200 + techIndex * 50}ms` }}
                >
                  {tech}
                </Badge>
              ))}
            </div>

            {/* Action buttons with unique designs */}
            <div className="flex gap-3">
              <Link href={project.github} target="_blank" className="flex-1">
                <Button
                  variant="outline"
                  className="w-full border-3 border-black dark:border-white rounded-2xl font-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] bg-transparent hover:bg-gradient-to-r hover:from-purple-100 hover:to-pink-100 dark:hover:from-gray-700 dark:hover:to-gray-600 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 dark:text-white transform hover:rotate-1"
                >
                  <Github className="h-4 w-4 mr-2" />
                  CODE
                </Button>
              </Link>
              <Link href={project.live} target="_blank" className="flex-1">
                <Button
                  className={`w-full bg-gradient-to-r ${getGradient(index)} hover:opacity-90 text-white rounded-2xl border-3 border-black dark:border-white font-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 transform hover:-rotate-1`}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  LIVE
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
