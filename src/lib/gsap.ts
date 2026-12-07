/**
 * Central GSAP setup: register plugins once here and import gsap/useGSAP
 * from this module, so every component shares the same configured instance.
 */
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'

gsap.registerPlugin(useGSAP)

export { gsap, useGSAP }
