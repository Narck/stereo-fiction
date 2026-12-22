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
      // Vite rewrites the module tags in production. Keep the first paint
      // behind the entry module so the transition captures the built gallery.
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html.replace(
            /<script type="module" crossorigin /g,
            '<script type="module" blocking="render" crossorigin ',
          )
        },
      },
    },
  ],
  build: {
    rolldownOptions: {
      input: ['index.html', 'portfolio/index.html'],
    },
  },
})
