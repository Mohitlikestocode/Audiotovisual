'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Play, Wand2, Layers, Download } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen relative overflow-hidden bg-black text-white selection:bg-purple-500/30">

      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-purple-600/20 blur-[128px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-blue-600/10 blur-[128px]" />
      </div>

      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center">
              <Play className="w-4 h-4 text-white fill-current" />
            </div>
            <span className="font-space font-bold text-xl tracking-tight">VoiceVista</span>
          </div>

          <Link href="/studio">
            <button className="px-5 py-2.5 rounded-full bg-white text-black font-medium text-sm hover:bg-gray-100 transition-colors flex items-center gap-2">
              Launch Studio <ArrowRight className="w-4 h-4" />
            </button>
          </Link>
        </div>
      </nav>

      <main className="pt-32 pb-20 relative z-10">

        {/* Hero Section */}
        <div className="container mx-auto px-6 text-center mb-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 text-xs font-medium mb-8">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
              </span>
              v2.0 is now live
            </div>

            <h1 className="text-5xl md:text-7xl font-space font-bold leading-tight mb-6">
              Turn Audio into <br />
              <span className="text-gradient">Viral Visuals</span>
            </h1>

            <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
              Create professional automated videos for social media. Zero editing skills required.
              Private, fast, and completely free.
            </p>

            <div className="flex flex-col md:flex-row items-center justify-center gap-4">
              <Link href="/studio">
                <button className="h-12 px-8 rounded-full bg-white text-black font-semibold hover:scale-105 transition-transform flex items-center gap-2">
                  Start Creating Now
                </button>
              </Link>
              <button className="h-12 px-8 rounded-full border border-white/10 hover:bg-white/5 transition-colors text-gray-300">
                View Gallery
              </button>
            </div>
          </motion.div>

          {/* Hero Demo Image */}
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-20 mx-auto max-w-5xl rounded-xl border border-white/10 shadow-2xl overflow-hidden glass-card aspect-video flex items-center justify-center relative group"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-purple-900/20 to-black/20" />

            {/* Mock UI */}
            <div className="relative z-10 text-center">
              <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 mb-4 group-hover:scale-110 transition-transform">
                <Play className="w-6 h-6 text-white ml-1" />
              </div>
              <p className="text-sm text-gray-400 font-mono">Ready to render</p>
            </div>
          </motion.div>
        </div>

        {/* Features */}
        <div className="container mx-auto px-6 grid md:grid-cols-3 gap-8">
          <FeatureCard
            icon={<Wand2 className="w-6 h-6 text-purple-400" />}
            title="AI-Powered"
            description="Automatic visuals that sync perfectly with your audio beat and flow."
          />
          <FeatureCard
            icon={<Layers className="w-6 h-6 text-pink-400" />}
            title="Premium Templates"
            description="Use our billion-dollar designs like 'Aurora' and 'Nebula' to stand out."
          />
          <FeatureCard
            icon={<Download className="w-6 h-6 text-blue-400" />}
            title="Instant Export"
            description="Render locally in your browser. No servers, no waiting, 100% private."
          />
        </div>

      </main>

      <footer className="border-t border-white/5 py-8 text-center text-gray-500 text-sm">
        <p>&copy; 2026 VoiceVista. Built for creators.</p>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="p-6 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors">
      <div className="w-12 h-12 rounded-lg bg-black/50 border border-white/5 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-space font-bold text-lg mb-2">{title}</h3>
      <p className="text-gray-400 leading-relaxed text-sm">{description}</p>
    </div>
  );
}
