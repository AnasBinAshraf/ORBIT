
import InfoLayout from '../layouts/InfoLayout'
import type { InfoSection } from '../types/info'

const sections: InfoSection[] = [
  {
    heading: 'Our story',
    paragraphs: [
      'Orbit started with a simple frustration: communities, conversations and shared work usually live in separate places. Chat is in one app, calls are in another, and tasks and plans are scattered somewhere else.',
      'We built Orbit to bring all of it together. It is one place where a community can talk, meet, plan and get things done.',
    ],
  },
  {
    heading: 'What Orbit is',
    paragraphs: [
      'Orbit is a real-time platform for communities, communication and collaboration. You can create a community or join one, then use its channels, calls and tools to stay connected with the people who matter to you.',
    ],
  },
  {
    heading: 'What you can do',
    paragraphs: [
      'Communities and channels: Create communities with text and voice channels, set up private channels, and manage members with roles and moderation tools.',
      'Messaging: Chat in real time, reply to messages, react, mention people, and search through past messages. Send direct messages to other members, with message requests and the option to block anyone you do not want to hear from.',
      'Voice and video: Join voice channels, turn on your camera and share your screen, all from your browser.',
      'Projects and teams: Organise work with project boards and tasks, group members into teams, and keep track of what has been done.',
      'Polls and schedules: Gather opinions with polls and find a time that works for everyone with shared schedules.',
      'Notifications and activity: Stay up to date with notifications, and review what has happened in a community through its activity log.',
    ],
  },
  {
    heading: 'Privacy and security',
    paragraphs: [
      'You sign in to Orbit with your own account, and permission checks on our servers decide who can see each community, channel and conversation. Private channels are visible only to the people who have been given access.',
      'You are in control of who can reach you. You can accept or decline message requests and block anyone at any time.',
      'To be clear about the limits: messages are stored on our servers and are not end-to-end encrypted. Please do not share passwords or highly sensitive information in chat.',
    ],
  },
  {
    heading: 'What we believe',
    paragraphs: [
      'Good communities are built on trust, respect and clear communication. We believe the people running a community should have the tools to keep it welcoming, and that every member should feel safe and in control of their own experience.',
      'We also believe software should feel good to use. Orbit is designed to be clear, calm and responsive, on both desktop and mobile.',
    ],
  },
  {
    heading: 'Who builds Orbit',
    paragraphs: [
      'Orbit is built and maintained by a small team of developers who care about making online communities better. We are always improving it, and your feedback helps us decide what to build next.',
    ],
  },
  {
    heading: 'Get in touch',
    paragraphs: [
      'Questions, feedback or ideas? We would love to hear from you at:',
      'hanianasir0937@gmail.com',
      'anasbinashraf2000@gmail.com',
    ],
  },
]

export default function About() {
  return <InfoLayout title="About Orbit" sections={sections} />
}
