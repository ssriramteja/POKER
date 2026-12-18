import { defineConfig, loadEnv, type PreviewServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import room from './api/room.ts'
import jira from './api/jira.ts'

function localApi(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/room', room)
  server.middlewares.use('/api/jira', jira)
}

export default defineConfig(({mode}) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), 'JIRA_'))
  return {
    plugins: [react(), {name: 'local-api', configureServer: localApi, configurePreviewServer: localApi}],
    build: {chunkSizeWarningLimit: 550},
  }
})
