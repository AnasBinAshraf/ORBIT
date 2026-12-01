import InfoLayout from '../layouts/InfoLayout'
import type { InfoSection } from '../types/info'

// Paste the Terms & Conditions content here. Each section has a heading and one or more paragraphs.
const sections: InfoSection[] = [
  {
    heading: '1. Acceptance of terms',
    paragraphs: ['Replace this text with your Terms & Conditions content.'],
  },
  {
    heading: '2. Using Orbit',
    paragraphs: ['Replace this text with your Terms & Conditions content.'],
  },
]

export default function Terms() {
  return (
    <InfoLayout
      title="Terms & Conditions"
      updated="Last updated: add a date here"
      sections={sections}
    />
  )
}