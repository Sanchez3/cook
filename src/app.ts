import type { PropsWithChildren } from 'react'
import { useLaunch } from '@tarojs/taro'
import { initCloudBase } from '@/services/cloud'
import './app.css'

function App({ children }: PropsWithChildren) {
  useLaunch(() => {
    initCloudBase()
  })

  return children
}

export default App
