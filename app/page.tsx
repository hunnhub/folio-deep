"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Github,
  Linkedin,
  Twitter,
  Mail,
  Code,
  Briefcase,
  Download,
  Star,
  GitFork,
  Calendar,
  MapPin,
  Phone,
  Globe,
  Menu,
  X,
  ArrowUp,
  Sun,
  Moon,
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import ProjectCard from "@/components/project-card"
import SkillCard from "@/components/skill-card"
import ExperienceCard from "@/components/experience-card"
import ContactForm from "@/components/contact-form"
import AnimatedSection from "@/components/animated-section"
import FloatingElements from "@/components/floating-elements"
import JourneySection from "@/components/journey-section"
import { useTheme } from "@/components/theme-provider"
import ScrollProgress from "@/components/scroll-progress"

export default function Portfolio() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300)
    }

    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY })
    }

    window.addEventListener("scroll", handleScroll)
    window.addEventListener("mousemove", handleMouseMove)

    return () => {
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("mousemove", handleMouseMove)
    }
  }, [])

  const skills = [
    { name: "JavaScript", level: 95, color: "bg-orange-500" },
    { name: "TypeScript", level: 90, color: "bg-red-500" },
    { name: "React", level: 95, color: "bg-green-500" },
    { name: "Next.js", level: 90, color: "bg-black dark:bg-white" },
    { name: "Node.js", level: 85, color: "bg-emerald-600" },
    { name: "Python", level: 80, color: "bg-teal-600" },
    { name: "MongoDB", level: 85, color: "bg-lime-600" },
    { name: "PostgreSQL", level: 80, color: "bg-cyan-600" },
    { name: "AWS", level: 75, color: "bg-amber-500" },
    { name: "Docker", level: 70, color: "bg-indigo-500" },
    { name: "Git", level: 90, color: "bg-rose-500" },
    { name: "GraphQL", level: 75, color: "bg-violet-500" },
  ]

  const projects = [
    {
      title: "E-Commerce Platform",
      description:
        "Full-stack e-commerce solution with React, Node.js, and MongoDB. Features include user authentication, payment integration, and admin dashboard.",
      tech: ["React", "Node.js", "MongoDB", "Stripe", "JWT"],
      github: "https://github.com/DeepakKumarKhatri",
      live: "#",
      image: "/placeholder.svg?height=200&width=400&text=E-Commerce+Platform",
    },
    {
      title: "Task Management App",
      description:
        "Collaborative task management application with real-time updates, drag-and-drop functionality, and team collaboration features.",
      tech: ["Next.js", "TypeScript", "Prisma", "PostgreSQL", "Socket.io"],
      github: "https://github.com/DeepakKumarKhatri",
      live: "#",
      image: "/placeholder.svg?height=200&width=400&text=Task+Management+App",
    },
    {
      title: "Weather Dashboard",
      description:
        "Real-time weather dashboard with location-based forecasts, interactive maps, and weather alerts using multiple APIs.",
      tech: ["React", "TypeScript", "OpenWeather API", "Mapbox", "Chart.js"],
      github: "https://github.com/DeepakKumarKhatri",
      live: "#",
      image: "/placeholder.svg?height=200&width=400&text=Weather+Dashboard",
    },
    {
      title: "Social Media Analytics",
      description:
        "Analytics dashboard for social media metrics with data visualization, automated reporting, and performance insights.",
      tech: ["Python", "Django", "PostgreSQL", "D3.js", "Redis"],
      github: "https://github.com/DeepakKumarKhatri",
      live: "#",
      image: "/placeholder.svg?height=200&width=400&text=Social+Media+Analytics",
    },
    {
      title: "AI Chat Application",
      description:
        "Intelligent chat application with AI-powered responses, real-time messaging, and conversation history management.",
      tech: ["Next.js", "OpenAI API", "WebSocket", "MongoDB", "Tailwind"],
      github: "https://github.com/DeepakKumarKhatri",
      live: "#",
      image: "/placeholder.svg?height=200&width=400&text=AI+Chat+Application",
    },
    {
      title: "Blockchain Voting System",
      description:
        "Secure voting system built on blockchain technology with smart contracts, voter verification, and transparent results.",
      tech: ["Solidity", "Web3.js", "React", "Ethereum", "IPFS"],
      github: "https://github.com/DeepakKumarKhatri",
      live: "#",
      image: "/placeholder.svg?height=200&width=400&text=Blockchain+Voting+System",
    },
  ]

  const experiences = [
    {
      title: "Senior Software Engineer",
      company: "Tech Innovations Inc.",
      period: "2022 - Present",
      description:
        "Leading development of scalable web applications using React, Node.js, and cloud technologies. Mentoring junior developers and architecting system solutions.",
      achievements: [
        "Increased application performance by 40%",
        "Led team of 5 developers",
        "Implemented CI/CD pipelines",
      ],
    },
    {
      title: "Software Engineer",
      company: "Digital Solutions Ltd.",
      period: "2020 - 2022",
      description:
        "Developed and maintained multiple client projects using modern web technologies. Collaborated with design and product teams to deliver high-quality solutions.",
      achievements: [
        "Delivered 15+ successful projects",
        "Reduced bug reports by 60%",
        "Improved code coverage to 85%",
      ],
    },
    {
      title: "Frontend Developer",
      company: "StartupXYZ",
      period: "2019 - 2020",
      description:
        "Built responsive web applications and collaborated with UX/UI designers to create engaging user experiences. Focused on performance optimization and accessibility.",
      achievements: [
        "Improved page load times by 50%",
        "Implemented responsive design system",
        "Enhanced accessibility compliance",
      ],
    },
  ]

  const blogs = [
    {
      title: "Building Scalable React Applications: Best Practices for 2024",
      excerpt:
        "Discover the latest patterns and techniques for building maintainable React applications that can scale with your team and user base.",
      publishedAt: "Dec 15, 2024",
      readTime: "8 min read",
      tags: ["React", "JavaScript", "Architecture"],
      url: "https://medium.com/@devdeepakkumar/building-scalable-react-applications-best-practices-for-2024",
      image: "/placeholder.svg?height=200&width=400&text=React+Best+Practices",
    },
    {
      title: "The Complete Guide to TypeScript in Node.js Projects",
      excerpt:
        "Learn how to set up, configure, and leverage TypeScript in your Node.js applications for better developer experience and code quality.",
      publishedAt: "Dec 8, 2024",
      readTime: "12 min read",
      tags: ["TypeScript", "Node.js", "Backend"],
      url: "https://medium.com/@devdeepakkumar/complete-guide-typescript-nodejs-projects",
      image: "/placeholder.svg?height=200&width=400&text=TypeScript+Node.js",
    },
    {
      title: "Mastering Database Design: From SQL to NoSQL",
      excerpt:
        "A comprehensive guide to choosing the right database for your project and designing efficient schemas that perform at scale.",
      publishedAt: "Nov 28, 2024",
      readTime: "15 min read",
      tags: ["Database", "SQL", "MongoDB"],
      url: "https://medium.com/@devdeepakkumar/mastering-database-design-sql-nosql",
      image: "/placeholder.svg?height=200&width=400&text=Database+Design",
    },
    {
      title: "Modern CSS Techniques: Grid, Flexbox, and Beyond",
      excerpt:
        "Explore advanced CSS techniques that will make your layouts more flexible, responsive, and maintainable in modern web development.",
      publishedAt: "Nov 20, 2024",
      readTime: "10 min read",
      tags: ["CSS", "Frontend", "Web Design"],
      url: "https://medium.com/@devdeepakkumar/modern-css-techniques-grid-flexbox-beyond",
      image: "/placeholder.svg?height=200&width=400&text=Modern+CSS",
    },
    {
      title: "Deploying Full-Stack Applications with Docker and AWS",
      excerpt:
        "Step-by-step guide to containerizing your applications and deploying them to AWS for production-ready scalability.",
      publishedAt: "Nov 12, 2024",
      readTime: "18 min read",
      tags: ["Docker", "AWS", "DevOps"],
      url: "https://medium.com/@devdeepakkumar/deploying-fullstack-docker-aws",
      image: "/placeholder.svg?height=200&width=400&text=Docker+AWS",
    },
    {
      title: "JavaScript Performance Optimization: Tips and Tricks",
      excerpt:
        "Learn practical techniques to optimize your JavaScript code for better performance, faster load times, and improved user experience.",
      publishedAt: "Oct 30, 2024",
      readTime: "14 min read",
      tags: ["JavaScript", "Performance", "Optimization"],
      url: "https://medium.com/@devdeepakkumar/javascript-performance-optimization-tips",
      image: "/placeholder.svg?height=200&width=400&text=JS+Performance",
    },
  ]

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: "smooth" })
    }
    setMobileMenuOpen(false)
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const StructuredData = () => (
    <>
      {/* Website Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Deepak Kumar Khatri Portfolio",
            url: "https://deepakkumarkhatri.dev",
            description:
              "Professional portfolio of Deepak Kumar Khatri, Software Engineer specializing in full-stack development",
            author: {
              "@type": "Person",
              name: "Deepak Kumar Khatri",
            },
            potentialAction: {
              "@type": "SearchAction",
              target: "https://deepakkumarkhatri.dev/?search={search_term_string}",
              "query-input": "required name=search_term_string",
            },
          }),
        }}
      />

      {/* Portfolio Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: "Software Development Portfolio",
            author: {
              "@type": "Person",
              name: "Deepak Kumar Khatri",
              jobTitle: "Software Engineer",
              url: "https://deepakkumarkhatri.dev",
            },
            description:
              "A comprehensive portfolio showcasing software development projects, skills, and professional experience",
            dateCreated: "2024-01-01",
            dateModified: new Date().toISOString(),
            keywords: "software development, web development, React, Node.js, portfolio",
            genre: "Technology Portfolio",
            inLanguage: "en-US",
          }),
        }}
      />

      {/* Blog Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Blog",
            name: "Deepak Kumar Khatri's Tech Blog",
            description: "Technical articles about web development, programming, and software engineering",
            url: "https://medium.com/@devdeepakkumar",
            author: {
              "@type": "Person",
              name: "Deepak Kumar Khatri",
            },
            publisher: {
              "@type": "Person",
              name: "Deepak Kumar Khatri",
            },
            inLanguage: "en-US",
          }),
        }}
      />
    </>
  )

  return (
    <>
      <StructuredData />
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 relative overflow-x-hidden transition-colors duration-500">
        <ScrollProgress />
        {/* Custom cursor */}
        <div
          className="fixed w-6 h-6 bg-orange-500 dark:bg-orange-400 rounded-full pointer-events-none z-50 mix-blend-difference transition-transform duration-150 ease-out hidden lg:block"
          style={{
            left: mousePosition.x - 12,
            top: mousePosition.y - 12,
            transform: `scale(${mousePosition.x > 0 ? 1 : 0})`,
          }}
        />

        <FloatingElements />

        {/* Navigation */}
        <nav className="fixed top-0 left-0 right-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b-4 border-black dark:border-white animate-slide-down transition-colors duration-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="text-2xl font-black animate-bounce-in dark:text-white">DEEPAK.DEV</div>

              {/* Desktop Navigation */}
              <div className="hidden md:flex items-center space-x-8">
                {["About", "Skills", "Projects", "Experience", "Blogs", "Contact"].map((item, index) => (
                  <button
                    key={item}
                    onClick={() => scrollToSection(item.toLowerCase())}
                    className="font-bold hover:text-orange-600 dark:text-white dark:hover:text-orange-400 transition-all duration-300 hover:scale-110 animate-fade-in"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    {item}
                  </button>
                ))}
                <Button
                  variant="outline"
                  size="icon"
                  onClick={toggleTheme}
                  className="border-2 border-black dark:border-white rounded-xl bg-transparent hover:bg-orange-100 dark:hover:bg-gray-700 transition-all duration-300 hover:rotate-180"
                >
                  {theme === "dark" ? (
                    <Sun className="h-5 w-5 text-yellow-500" />
                  ) : (
                    <Moon className="h-5 w-5 text-gray-700" />
                  )}
                </Button>
              </div>

              {/* Mobile menu button */}
              <div className="md:hidden flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={toggleTheme}
                  className="border-2 border-black dark:border-white rounded-xl bg-transparent hover:bg-orange-100 dark:hover:bg-gray-700 transition-all duration-300"
                >
                  {theme === "dark" ? (
                    <Sun className="h-5 w-5 text-yellow-500" />
                  ) : (
                    <Moon className="h-5 w-5 text-gray-700 dark:text-white" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="border-2 border-black dark:border-white rounded-xl bg-transparent hover:bg-orange-100 dark:hover:bg-gray-700 transition-all duration-300 hover:rotate-180"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? (
                    <X className="h-5 w-5 dark:text-white" />
                  ) : (
                    <Menu className="h-5 w-5 dark:text-white" />
                  )}
                </Button>
              </div>
            </div>

            {/* Mobile Navigation */}
            <div
              className={`md:hidden border-t-2 border-black dark:border-white bg-white/90 dark:bg-gray-900/90 backdrop-blur-md transition-all duration-300 ${
                mobileMenuOpen ? "max-h-64 opacity-100" : "max-h-0 opacity-0"
              } overflow-hidden`}
            >
              <div className="px-2 pt-2 pb-3 space-y-1">
                {["About", "Skills", "Projects", "Experience", "Blogs", "Contact"].map((item) => (
                  <button
                    key={item}
                    onClick={() => scrollToSection(item.toLowerCase())}
                    className="block px-3 py-2 font-bold hover:bg-orange-100 dark:hover:bg-gray-700 dark:text-white rounded-xl w-full text-left transition-all duration-300 hover:translate-x-2"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="animate-slide-up">
                <div className="mb-6">
                  <Badge className="bg-orange-500 text-white border-2 border-black dark:border-white rounded-xl font-bold text-sm px-4 py-2 mb-4 animate-pulse-scale">
                    Available for Work
                  </Badge>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black mb-4 leading-tight animate-text-reveal dark:text-white">
                    HI, I'M{" "}
                    <span className="bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent animate-gradient">
                      DEEPAK KUMAR
                    </span>
                  </h1>
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-700 dark:text-gray-300 mb-6 animate-slide-up-delay">
                    Software Engineer & Problem Solver
                  </h2>
                  <p className="text-lg text-gray-600 dark:text-gray-400 mb-8 leading-relaxed animate-fade-in-up">
                    I craft exceptional digital experiences with modern web technologies. Passionate about clean code,
                    innovative solutions, and turning ideas into reality.
                  </p>
                </div>

                <div className="flex flex-wrap gap-4 mb-8 animate-slide-up-delay-2">
                  <Button
                    onClick={() => scrollToSection("projects")}
                    className="bg-black hover:bg-black/80 text-white rounded-xl border-2 border-black dark:border-white font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] px-8 py-3 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300"
                  >
                    View My Work
                  </Button>
                  <Button
                    variant="outline"
                    className="rounded-xl border-2 border-black dark:border-white font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] px-8 py-3 bg-transparent hover:bg-orange-100 dark:hover:bg-gray-700 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 dark:text-white"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download CV
                  </Button>
                </div>

                <div className="flex gap-4 animate-slide-up-delay-3">
                  {[
                    { href: "https://github.com/DeepakKumarKhatri", icon: Github },
                    { href: "https://www.linkedin.com/in/deepakkumarkhatri/", icon: Linkedin },
                    { href: "https://x.com/DeepKumarKhatri", icon: Twitter },
                    { href: "mailto:khatrideepak112@gmail.com", icon: Mail },
                  ].map(({ href, icon: Icon }, index) => (
                    <Link key={href} href={href} target="_blank">
                      <Button
                        variant="outline"
                        size="icon"
                        className="rounded-xl border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] bg-transparent hover:bg-orange-100 dark:hover:bg-gray-700 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 hover:rotate-12"
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        <Icon className="h-5 w-5 dark:text-white" />
                      </Button>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="relative animate-slide-up-delay">
                <div className="relative z-10">
                  <Card className="border-4 border-black dark:border-white rounded-xl overflow-hidden shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] bg-gradient-to-br from-orange-500 to-red-500 p-8 text-white hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500">
                    <div className="text-center">
                      <div className="w-32 h-32 mx-auto mb-6 bg-white/20 rounded-full border-4 border-white flex items-center justify-center animate-float overflow-hidden">
                        <Image
                          src="https://avatars.githubusercontent.com/u/86526696?v=4"
                          alt="Deepak Kumar Khatri"
                          width={120}
                          height={120}
                          className="rounded-full object-cover"
                        />
                      </div>
                      <h3 className="text-2xl font-bold mb-2">Deepak Kumar Khatri</h3>
                      <p className="text-lg opacity-90 mb-4">Software Engineer</p>
                      <div className="flex justify-center gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          <span>Pakistan</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          <span>5+ Years</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Decorative elements */}
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-green-400 rounded-xl border-4 border-black dark:border-white transform rotate-12 animate-spin-slow"></div>
                <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-orange-400 rounded-xl border-4 border-black dark:border-white transform -rotate-12 animate-bounce-slow"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Journey Section */}
        <JourneySection />

        {/* About Section */}
        <AnimatedSection id="about" className="py-16 px-4 sm:px-6 lg:px-8 bg-white/50 dark:bg-gray-800/50">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-black mb-12 text-center dark:text-white">ABOUT ME</h2>
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <Card className="border-4 border-black dark:border-white rounded-xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] bg-gradient-to-br from-green-400 to-teal-500 text-white hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500">
                  <h3 className="text-2xl font-bold mb-4">Professional Summary</h3>
                  <p className="text-lg leading-relaxed mb-4">
                    Experienced Software Engineer with 5+ years of expertise in full-stack development. I specialize in
                    building scalable web applications using modern JavaScript frameworks, backend technologies, and
                    cloud platforms.
                  </p>
                  <p className="text-lg leading-relaxed">
                    When I'm not coding, you'll find me exploring new technologies, contributing to open source
                    projects, or sharing knowledge with the developer community through technical blogs and mentoring.
                  </p>
                </Card>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: Code, number: "50+", text: "Projects Completed", color: "bg-orange-400" },
                  { icon: Briefcase, number: "5+", text: "Years Experience", color: "bg-red-400" },
                  { icon: Star, number: "100+", text: "GitHub Stars", color: "bg-green-400" },
                  { icon: GitFork, number: "25+", text: "Open Source", color: "bg-teal-400" },
                ].map(({ icon: Icon, number, text, color }, index) => (
                  <Card
                    key={text}
                    className={`border-4 border-black dark:border-white rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] ${color} hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 animate-scale-in`}
                    style={{ animationDelay: `${index * 200}ms` }}
                  >
                    <Icon className="h-8 w-8 mb-2" />
                    <h4 className="font-bold text-lg dark:text-white">{number}</h4>
                    <p className="text-sm dark:text-white">{text}</p>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </AnimatedSection>

        {/* Skills Section */}
        <AnimatedSection id="skills" className="py-16 px-4 sm:px-6 lg:px-8 dark:bg-gray-900/50">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-black mb-12 text-center dark:text-white">SKILLS & TECHNOLOGIES</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {skills.map((skill, index) => (
                <SkillCard key={skill.name} skill={skill} index={index} />
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* Projects Section */}
        <AnimatedSection id="projects" className="py-16 px-4 sm:px-6 lg:px-8 bg-white/50 dark:bg-gray-800/50">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-black mb-12 text-center dark:text-white">FEATURED PROJECTS</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map((project, index) => (
                <ProjectCard key={project.title} project={project} index={index} />
              ))}
            </div>
            <div className="text-center mt-12">
              <Link href="https://github.com/DeepakKumarKhatri" target="_blank">
                <Button className="bg-black hover:bg-black/80 text-white rounded-xl border-2 border-black dark:border-white font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] px-8 py-3 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 animate-pulse-scale">
                  <Github className="h-4 w-4 mr-2" />
                  View All Projects
                </Button>
              </Link>
            </div>
          </div>
        </AnimatedSection>

        {/* Experience Section */}
        <AnimatedSection id="experience" className="py-16 px-4 sm:px-6 lg:px-8 dark:bg-gray-900/50">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-black mb-12 text-center dark:text-white">WORK EXPERIENCE</h2>
            <div className="space-y-8">
              {experiences.map((experience, index) => (
                <ExperienceCard key={experience.title} experience={experience} index={index} />
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* Blogs Section */}
        <AnimatedSection id="blogs" className="py-16 px-4 sm:px-6 lg:px-8 bg-white/50 dark:bg-gray-800/50">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl sm:text-4xl font-black mb-4 dark:text-white">LATEST BLOGS</h2>
              <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                Sharing knowledge and insights about web development, programming, and technology trends.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {blogs.map((blog, index) => (
                <Card
                  key={blog.title}
                  className={`border-4 border-black dark:border-white rounded-xl overflow-hidden shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] bg-white dark:bg-gray-800 hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500 animate-scale-in group cursor-pointer`}
                  style={{ animationDelay: `${index * 200}ms` }}
                >
                  <Link href={blog.url} target="_blank" className="block">
                    <div className="relative h-48 bg-gradient-to-br from-teal-400 to-blue-500 overflow-hidden">
                      <Image
                        src={blog.image || "/placeholder.svg"}
                        alt={blog.title}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors duration-300" />
                    </div>

                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-3">
                        <Badge className="bg-orange-500 text-white border-0 rounded-lg font-bold text-xs">
                          {blog.readTime}
                        </Badge>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{blog.publishedAt}</span>
                      </div>

                      <h3 className="text-lg font-bold mb-3 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors duration-300 dark:text-white line-clamp-2">
                        {blog.title}
                      </h3>

                      <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm leading-relaxed line-clamp-3">
                        {blog.excerpt}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {blog.tags.map((tag, tagIndex) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className={`border-2 border-black dark:border-white rounded-lg font-bold text-xs transition-all duration-300 hover:bg-orange-100 dark:hover:bg-gray-700 dark:text-white animate-slide-in-right`}
                            style={{ animationDelay: `${index * 200 + tagIndex * 50}ms` }}
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </Link>
                </Card>
              ))}
            </div>

            <div className="text-center">
              <Link href="https://medium.com/@devdeepakkumar" target="_blank">
                <Button className="bg-black hover:bg-black/80 text-white rounded-xl border-2 border-black dark:border-white font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] px-8 py-3 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 animate-pulse-scale">
                  <Globe className="h-4 w-4 mr-2" />
                  Read More on Medium
                </Button>
              </Link>
            </div>
          </div>
        </AnimatedSection>

        {/* Contact Section */}
        <AnimatedSection id="contact" className="py-16 px-4 sm:px-6 lg:px-8 bg-white/50 dark:bg-gray-800/50">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-black mb-12 text-center dark:text-white">LET'S WORK TOGETHER</h2>
            <div className="grid lg:grid-cols-2 gap-12">
              <div>
                <Card className="border-4 border-black dark:border-white rounded-xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,1)] bg-gradient-to-br from-orange-500 to-red-500 text-white mb-8 hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[12px_12px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-4px] transition-all duration-500">
                  <h3 className="text-2xl font-bold mb-4">Get In Touch</h3>
                  <p className="text-lg mb-6">
                    I'm always interested in new opportunities and exciting projects. Let's discuss how we can work
                    together!
                  </p>
                  <div className="space-y-4">
                    {[
                      { icon: Mail, text: "khatrideepak112@gmail.com" },
                      { icon: Phone, text: "+92 333 3760281" },
                      { icon: MapPin, text: "Pakistan" },
                      { icon: Globe, text: "Available Worldwide" },
                    ].map(({ icon: Icon, text }) => (
                      <div key={text} className="flex items-center gap-3 animate-slide-in-left dark:text-white">
                        <Icon className="h-5 w-5" />
                        <span>{text}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="flex gap-4">
                  {[
                    { href: "https://github.com/DeepakKumarKhatri", icon: Github, text: "GitHub" },
                    { href: "https://www.linkedin.com/in/deepakkumarkhatri/", icon: Linkedin, text: "LinkedIn" },
                    { href: "https://x.com/DeepKumarKhatri", icon: Twitter, text: "Twitter" },
                  ].map(({ href, icon: Icon, text }) => (
                    <Link key={href} href={href} target="_blank" className="flex-1">
                      <Button
                        variant="outline"
                        className="w-full rounded-xl border-2 border-black dark:border-white font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] bg-transparent hover:bg-orange-100 dark:hover:bg-gray-700 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px] transition-all duration-300 dark:text-white"
                      >
                        <Icon className="h-4 w-4 mr-2" />
                        {text}
                      </Button>
                    </Link>
                  ))}
                </div>
              </div>

              <ContactForm />
            </div>
          </div>
        </AnimatedSection>

        {/* Scroll to top button */}
        <Button
          onClick={scrollToTop}
          className={`fixed bottom-8 right-8 z-40 bg-orange-500 hover:bg-orange-600 text-white rounded-full border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] p-3 transition-all duration-300 ${
            showScrollTop
              ? "translate-y-0 opacity-100 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-[-2px]"
              : "translate-y-16 opacity-0"
          }`}
        >
          <ArrowUp className="h-5 w-5" />
        </Button>

        {/* Footer */}
        <footer className="bg-black dark:bg-gray-900 text-white py-8 px-4 sm:px-6 lg:px-8 transition-colors duration-500">
          <div className="max-w-7xl mx-auto text-center">
            <div className="text-2xl font-black mb-4 animate-bounce-in">DEEPAK.DEV</div>
            <p className="text-gray-400 mb-4">© 2024 Deepak Kumar Khatri. All rights reserved.</p>
            <div className="flex justify-center gap-4">
              {[
                { href: "https://github.com/DeepakKumarKhatri", icon: Github },
                { href: "https://www.linkedin.com/in/deepakkumarkhatri/", icon: Linkedin },
                { href: "https://x.com/DeepKumarKhatri", icon: Twitter },
              ].map(({ href, icon: Icon }) => (
                <Link key={href} href={href} target="_blank">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-white hover:text-orange-400 hover:scale-110 transition-all duration-300"
                  >
                    <Icon className="h-5 w-5" />
                  </Button>
                </Link>
              ))}
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}
