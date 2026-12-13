// Vite configuration: Vite is the tool that runs the app while we develop
// and bundles it into plain files for publishing.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative paths so the built app works from any web address (e.g. GitHub Pages).
  base: './',
})
