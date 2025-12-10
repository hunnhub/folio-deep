"use client"

export default function FloatingElements() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Floating geometric shapes */}
      <div className="absolute top-20 left-10 w-8 h-8 bg-orange-400 rounded-full border-2 border-black animate-float-1"></div>
      <div className="absolute top-40 right-20 w-6 h-6 bg-green-400 rotate-45 border-2 border-black animate-float-2"></div>
      <div className="absolute top-60 left-1/4 w-4 h-4 bg-red-400 rounded-full border-2 border-black animate-float-3"></div>
      <div className="absolute bottom-40 right-10 w-10 h-10 bg-teal-400 rotate-12 border-2 border-black animate-float-1"></div>
      <div className="absolute bottom-60 left-20 w-5 h-5 bg-orange-400 rounded-full border-2 border-black animate-float-2"></div>
      <div className="absolute top-1/2 right-1/4 w-7 h-7 bg-green-400 rotate-45 border-2 border-black animate-float-3"></div>
    </div>
  )
}
