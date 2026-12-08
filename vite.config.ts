import { defineConfig } from 'vite'
import fs from 'node:fs'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

function discoverWritingEntries(): Record<string, string> {
  const writingDir = path.resolve(__dirname, 'writing')
  if (!fs.existsSync(writingDir)) return {}
  const entries: Record<string, string> = {}
  for (const file of fs.readdirSync(writingDir).sort()) {
    if (!file.endsWith('.html')) continue
    const slug = file.replace(/\.html$/, '')
    const key = `writing_${slug.replace(/[^a-zA-Z0-9]+/g, '_')}`
    entries[key] = path.resolve(writingDir, file)
  }
  return entries
}


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

export default defineConfig({
  plugins: [
    figmaAssetResolver(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  build: {
    // Output built files to dist/ for deployment
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        resume: path.resolve(__dirname, 'resume.html'),
        writing: path.resolve(__dirname, 'writing.html'),
        ...discoverWritingEntries(),
        csAiReady: path.resolve(__dirname, 'case-studies/ai-ready-design-system.html'),
        csValueDriven: path.resolve(__dirname, 'case-studies/value-driven-alignment.html'),
        csCrossPlatform: path.resolve(__dirname, 'case-studies/cross-platform-evolution.html'),
      },
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
