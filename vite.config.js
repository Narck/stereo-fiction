import { defineConfig } from 'vite'

// Match the directory redirect used by static hosts. Without the slash,
// Vite's default fallback can serve the home page for a portfolio link.
function portfolioRoute(server) {
  server.middlewares.use((request, response, next) => {
    const [path] = request.url.split('?')
    if (path !== '/portfolio') return next()
    response.writeHead(308, {
      Location: '/portfolio/' + request.url.slice(path.length),
    })
    response.end()
  })
}

export default defineConfig({
  plugins: [
    {
      name: 'portfolio-directory',
      configureServer: portfolioRoute,
      configurePreviewServer: portfolioRoute,
    },
  ],
  build: {
    rolldownOptions: {
      input: ['index.html', 'portfolio/index.html'],
    },
  },
})
