import { mount } from 'svelte'
import App from './App.svelte'
import { desk, session } from './session.svelte'
import './main.css'
import './panes.css'

const canvas = document.querySelector<HTMLCanvasElement>('#field')!
mount(App, {target: document.getElementById('app')!})
async function start() {
  const { Field } = await import('./engine/field')
  const field = new Field(canvas, session)
  await field.init()
  session.attach(field)
  if (import.meta.env.DEV || import.meta.env.VITE_DEBUG_PANEL === 'true') {
    void import('./bridge').then(({ connect }) => connect(field, session))
  }
  field.start()
}
start().catch(error => {
  console.error(error)
  desk.error = '无法初始化 3D 现场，请在支持 WebGPU 或 WebGL 2 的浏览器中启用硬件加速后重试。'
})
if (import.meta.env.PROD && import.meta.env.VITE_DEBUG_PANEL !== 'true' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(console.warn))
}
