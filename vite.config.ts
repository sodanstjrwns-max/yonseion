import build from '@hono/vite-build/cloudflare-pages'
import devServer from '@hono/vite-dev-server'
import adapter from '@hono/vite-dev-server/cloudflare'
import { defineConfig } from 'vite'
// @ts-ignore 설정 파일만 Node 에서 실행된다
import { createHash } from 'node:crypto'
// @ts-ignore 위와 같음
import { readFileSync } from 'node:fs'

// 화면 스타일·연출·서체 파일은 내용 해시로 ?v= 를 붙인다(/static/* 1년 immutable 캐시 — 고정 번호면 옛 파일이 남는다)
const hash = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10)

export default defineConfig({
  define: {
    __RTE_VIDEO_V__: JSON.stringify(hash('public/static/js/rte-video.js')),
    __ON_CSS_V__: JSON.stringify(hash('public/static/on/on.css')),
    __SUB_CSS_V__: JSON.stringify(hash('public/static/on/sub.css')),
    __ON_JS_V__: JSON.stringify(hash('public/static/on/on.js')),
    __SUB_JS_V__: JSON.stringify(hash('public/static/on/sub.js')),
  },
  plugins: [
    build(),
    devServer({
      adapter,
      entry: 'src/index.tsx'
    })
  ]
})
