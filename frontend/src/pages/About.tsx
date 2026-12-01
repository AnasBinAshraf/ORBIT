import InfoLayout from '../layouts/InfoLayout'
import type { InfoSection } from '../types/info'

// Paste the About content here. Each section has a heading and one or more paragraphs.
const sections: InfoSection[] = [
  {
    heading: 'Our story',
    paragraphs: ['Replace this text with your About content.'],
  },
  {
    heading: 'What we believe',
    paragraphs: ['Replace this text with your About content.'],
  },
]

export default function About() {
  return <InfoLayout title="About Orbit" sections={sections} />
}