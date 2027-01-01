import {build} from 'esbuild'
import {mkdirSync,chmodSync,copyFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for (const file of ['index.html','style.css','mark.svg']) copyFileSync('src/'+file,'dist/'+file)
await build({entryPoints:['src/web.ts'],bundle:true,target:'safari16',outfile:'dist/web.js'})
await build({entryPoints:['src/cli.ts'],platform:'node',bundle:true,format:'esm',target:'node22',outfile:'dist/cli.mjs',banner:{js:'#!/usr/bin/env node'}})
chmodSync('dist/cli.mjs',0o755)

// Check in the self-contained runtime so a plugin install never runs npm.
const runtime='plugins/busy-clawd-for-codex/runtime/'
mkdirSync(runtime,{recursive:true})
for (const file of ['index.html','style.css','mark.svg','web.js']) copyFileSync('dist/'+file,runtime+file)
await build({entryPoints:['src/plugin.ts'],platform:'node',bundle:true,format:'esm',target:'node20',outfile:runtime+'live.mjs'})
await build({entryPoints:['src/windows-composer.ts'],platform:'node',bundle:true,format:'cjs',target:'node22',outfile:runtime+'windows/composer.cjs'})
