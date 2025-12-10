"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Code2,
  Rocket,
  Trophy,
  Users,
  BookOpen,
  Lightbulb,
  Target,
  Zap,
  Heart,
  Coffee,
  Laptop,
  Globe,
} from "lucide-react"

export default function JourneySection() {
  const journeySteps = [
    {
      year: "2019",
      title: "The Beginning",
      description:
        "Started my coding journey with HTML, CSS, and JavaScript. Built my first website and fell in love with creating digital experiences.",
      icon: Code2,
      color: "from-orange-400 to-red-500",
      achievements: ["First website deployed", "Learned fundamentals", "Joined coding community"],
    },
    {
      year: "2020",
      title: "Frontend Mastery",
      description:
        "Dove deep into React and modern frontend frameworks. Started building interactive applications and learned about state management.",
      icon: Laptop,
      color: "from-green-400 to-teal-500",
      achievements: ["Mastered React", "Built 10+ projects", "Learned Redux"],
    },
    {
      year: "2021",
      title: "Full Stack Evolution",
      description:
        "Expanded to backend development with Node.js and databases. Started working on complete web applications from frontend to backend.",
      icon: Globe,
      color: "from-blue-400 to-purple-500",
      achievements: ["Node.js expertise", "Database design", "API development"],
    },
    {
      year: "2022",
      title: "Professional Growth",
      description:
        "Joined my first tech company as a Software Engineer. Learned about scalable architecture, team collaboration, and agile development.",
      icon: Rocket,
      color: "from-purple-400 to-pink-500",
      achievements: ["First tech job", "Team leadership", "Agile methodology"],
    },
    {
      year: "2023",
      title: "Innovation & Leadership",
      description:
        "Led development teams and architected complex systems. Started mentoring junior developers and contributing to open source projects.",
      icon: Users,
      color: "from-yellow-400 to-orange-500",
      achievements: ["Team leadership", "Open source", "Mentoring"],
    },
    {
      year: "2024",
      title: "Current Focus",
      description:
        "Focusing on cutting-edge technologies like AI integration, cloud architecture, and building scalable solutions that impact millions of users.",
      icon: Zap,
      color: "from-cyan-400 to-blue-500",
      achievements: ["AI integration", "Cloud architecture", "Scale optimization"],
    },
  ]

  const skills = [
    { name: "Problem Solving", icon: Lightbulb },
    { name: "Team Leadership", icon: Users },
    { name: "Continuous Learning", icon: BookOpen },
    { name: "Innovation", icon: Target },
    { name: "Passion", icon: Heart },
    { name: "Dedication", icon: Coffee },
  ]

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden dark:bg-gray-900/30">
      {/* Background decorative elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-32 h-32 bg-orange-200 dark:bg-orange-900/30 rounded-full blur-3xl animate-pulse"></div>
        <div
          className="absolute bottom-20 right-10 w-40 h-40 bg-green-200 dark:bg-green-900/30 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        ></div>
        <div
          className="absolute top-1/2 left-1/2 w-24 h-24 bg-red-200 dark:bg-red-900/30 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "2s" }}
        ></div>
      </div>

      <div className="max-w-7xl mx-auto relative">
        <div className="text-center mb-16">
          <h2 className="text-4xl sm:text-5xl font-black mb-6 dark:text-white">
            MY{" "}
            <span className="bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">JOURNEY</span>
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto leading-relaxed">
            From curious beginner to experienced Software Engineer - here's the story of my evolution in the world of
            technology, filled with challenges, growth, and countless lines of code.
          </p>
        </div>

        {/* Timeline */}
        <div className="relative">
          {/* Central line */}
          <div className="absolute left-1/2 transform -translate-x-1/2 w-1 h-full bg-gradient-to-b from-orange-500 via-green-500 to-blue-500 rounded-full hidden lg:block"></div>

          <div className="space-y-16">
            {journeySteps.map((step, index) => (
              <div
                key={step.year}
                className="relative opacity-100 translate-y-0 animate-fade-in-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div
                  className={`lg:flex items-center ${index % 2 === 0 ? "lg:flex-row" : "lg:flex-row-reverse"} gap-8`}
                >
                  {/* Content Card */}
                  <div className="lg:w-5/12">
                    <Card
                      className={`border-4 border-black dark:border-white rounded-xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] bg-gradient-to-br ${step.color} text-white hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500 group`}
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <Badge className="bg-black/20 text-white border-2 border-white rounded-xl font-bold text-lg px-4 py-2">
                          {step.year}
                        </Badge>
                        <step.icon className="h-8 w-8 group-hover:rotate-12 transition-transform duration-300" />
                      </div>

                      <h3 className="text-2xl font-bold mb-3 group-hover:scale-105 transition-transform duration-300">
                        {step.title}
                      </h3>

                      <p className="text-lg leading-relaxed mb-4 opacity-90">{step.description}</p>

                      <div className="space-y-2">
                        <h4 className="font-bold text-sm uppercase tracking-wide">Key Milestones:</h4>
                        {step.achievements.map((achievement, achievementIndex) => (
                          <div
                            key={achievementIndex}
                            className="flex items-start gap-2 animate-slide-in-right"
                            style={{ animationDelay: `${index * 100 + achievementIndex * 50}ms` }}
                          >
                            <Trophy className="h-4 w-4 text-yellow-300 mt-0.5 flex-shrink-0" />
                            <span className="text-sm">{achievement}</span>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>

                  {/* Timeline dot */}
                  <div className="hidden lg:flex lg:w-2/12 justify-center">
                    <div
                      className={`w-6 h-6 bg-gradient-to-br ${step.color} rounded-full border-4 border-white dark:border-gray-900 shadow-lg animate-pulse-scale`}
                    ></div>
                  </div>

                  {/* Visual Element */}
                  <div className="lg:w-5/12 mt-6 lg:mt-0">
                    <div
                      className={`relative p-8 rounded-xl bg-gradient-to-br ${step.color} border-4 border-black dark:border-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500 group`}
                    >
                      <step.icon className="h-24 w-24 text-white mx-auto group-hover:scale-110 group-hover:rotate-12 transition-all duration-500" />

                      {/* Floating particles */}
                      <div className="absolute inset-0 pointer-events-none">
                        {[...Array(6)].map((_, i) => (
                          <div
                            key={i}
                            className="absolute w-2 h-2 bg-white/30 rounded-full animate-float-particle"
                            style={{
                              left: `${20 + i * 15}%`,
                              top: `${30 + (i % 2) * 40}%`,
                              animationDelay: `${i * 0.5}s`,
                              animationDuration: `${3 + i * 0.5}s`,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Skills & Values Section */}
        <div className="mt-20 text-center">
          <h3 className="text-3xl font-black mb-8 dark:text-white">CORE VALUES & SKILLS</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {skills.map((skill, index) => (
              <Card
                key={skill.name}
                className={`border-4 border-black dark:border-white rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] bg-white dark:bg-gray-800 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 group animate-scale-in`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <skill.icon className="h-8 w-8 mx-auto mb-2 text-orange-500 group-hover:scale-110 group-hover:rotate-12 transition-all duration-300" />
                <p className="font-bold text-sm dark:text-white">{skill.name}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* Quote Section */}
        <div className="mt-16 text-center">
          <Card className="border-4 border-black dark:border-white rounded-xl p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] bg-gradient-to-br from-orange-500 to-red-500 text-white max-w-4xl mx-auto hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500">
            <blockquote className="text-2xl font-bold italic mb-4">
              "The journey of a thousand miles begins with a single step. In programming, every line of code is a step
              towards building something amazing."
            </blockquote>
            <p className="text-lg opacity-90">- My Philosophy on Software Development</p>
          </Card>
        </div>
      </div>
    </section>
  )
}
