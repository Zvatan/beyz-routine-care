import './styles.css'
import './core/i18n/i18n'
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { installChunkErrorRecovery, installGlobalErrorHandlers } from './app/errorReporting'
import { createAppRouter } from './app/router'
import { installTypeScale } from './design/typeScale'

installGlobalErrorHandlers()
installChunkErrorRecovery()
installTypeScale()

const router = createAppRouter()
const root = document.getElementById('root')
if (!root) throw new Error('#root missing')

createRoot(root).render(
  <StrictMode>
    {/* reducedMotion="user": transform animations are dropped when iOS "Reduce Motion" is on */}
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        <RouterProvider router={router} />
      </LazyMotion>
    </MotionConfig>
  </StrictMode>,
)
