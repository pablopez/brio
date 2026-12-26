import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app/styles/entrypoint.css'
import { App } from './app/App'
import { LocalWorkoutRepository } from '@/entities/workout'

const repository = new LocalWorkoutRepository()
createRoot(document.getElementById('root')!).render(
  <StrictMode><App repository={repository} /></StrictMode>,
)
