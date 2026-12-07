/**
 * Central GSAP setup: register plugins once here and import gsap/useGSAP
 * from this module, so every component shares the same configured instance.
 */
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export { gsap, ScrollTrigger, useGSAP }
