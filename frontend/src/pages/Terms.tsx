import InfoLayout from '../layouts/InfoLayout'
import type { InfoSection } from '../types/info'

const sections: InfoSection[] = [
  {
    heading: '1. Acceptance of terms',
    paragraphs: [
      'By creating an account or using Orbit, you agree to these Terms & Conditions. If you do not agree, please do not use Orbit.',
    ],
  },
  {
    heading: '2. Eligibility',
    paragraphs: [
      'You must be at least 13 years old to use Orbit. If you are under the age of majority where you live, you must have permission from a parent or guardian.',
    ],
  },
  {
    heading: '3. Your account',
    paragraphs: [
      'You are responsible for the information you provide when you register and for keeping it accurate. Keep your password private, and tell us right away if you think someone else has used your account.',
      'You are responsible for everything that happens under your account.',
    ],
  },
  {
    heading: '4. Using Orbit',
    paragraphs: [
      'Orbit lets you create and join communities, chat in channels and direct messages, take part in voice and video calls, share your screen, and use tools such as projects, tasks, teams, polls and schedules.',
      'You agree to use Orbit only for lawful purposes and in line with these terms.',
    ],
  },
  {
    heading: '5. Communities and moderation',
    paragraphs: [
      'Communities are run by their owners and moderators, who can set roles, create private channels, and remove or ban members who break the rules.',
      'Community owners and moderators are responsible for the communities they manage.',
    ],
  },
  {
    heading: '6. Your content',
    paragraphs: [
      'You own the messages, files, images and other content you post on Orbit. By posting content, you give us permission to store, display and deliver it to the people you share it with, so that Orbit can work.',
      'You are responsible for your content. Only post things you have the right to share.',
    ],
  },
  {
    heading: '7. Messages, calls and screen sharing',
    paragraphs: [
      'Messages and calls are shared with the people in the channel or conversation. Anyone you share content with can see, copy or record it, so think before you share.',
      'Do not record or share other people’s calls, messages or screens without their permission.',
    ],
  },
  {
    heading: '8. Acceptable use',
    paragraphs: [
      'You agree not to harass, threaten or abuse other people, or post content that is hateful, illegal, sexually exploitative or that violates someone else’s rights.',
      'You also agree not to send spam, impersonate others, attempt to access accounts or data that are not yours, disrupt or overload Orbit, or try to break or bypass its security and permission systems.',
    ],
  },
  {
    heading: '9. Blocking and privacy between users',
    paragraphs: [
      'You can block other users and decide whether to accept message requests. Please respect these choices and do not try to get around them.',
    ],
  },
  {
    heading: '10. Security and privacy',
    paragraphs: [
      'You sign in with your own account, and our servers check permissions to decide who can access each community, channel and conversation. Private channels are available only to the people who have been given access.',
      'Messages and files are stored on our servers. Orbit is end-to-end encrypted, so please do not share passwords or highly sensitive information in chat.',
      'We do not routinely review private conversations. We may access content when it is needed to run, protect or fix Orbit, when someone reports it to us, or when the law requires it.',
    ],
  },
  {
    heading: '11. Reporting and enforcement',
    paragraphs: [
      'If you see content or behaviour that breaks these terms, report it to the community’s moderators or contact us at the address below.',
      'When something is reported, we may review it and take action, including removing content, restricting features, or suspending or ending an account. We may also act on communities or accounts that we find breaking these terms in other ways.',
    ],
  },
  {
    heading: '12. Availability and changes to Orbit',
    paragraphs: [
      'We work to keep Orbit running smoothly, but we cannot promise it will always be available or free of errors. We may update, change or remove features at any time.',
    ],
  },
  {
    heading: '13. Suspension and termination',
    paragraphs: [
      'You can stop using Orbit and ask for your account to be deleted at any time.',
      'We may suspend or end your access if you break these terms or put other people or Orbit at risk.',
    ],
  },
  {
    heading: '14. Disclaimers',
    paragraphs: [
      'Orbit is provided “as is” and “as available”, without warranties of any kind. We do not guarantee that Orbit will meet your needs or that it will be secure or error free.',
      'We are not responsible for content posted by users.',
    ],
  },
  {
    heading: '15. Limitation of liability',
    paragraphs: [
      'To the extent allowed by law, Orbit and its developers are not liable for any indirect, incidental or consequential damages, or for any loss of data, that results from your use of Orbit.',
    ],
  },
  {
    heading: '16. Changes to these terms',
    paragraphs: [
      'We may update these terms from time to time. When we do, we will change the date at the top of this page. If you keep using Orbit after a change, you accept the updated terms.',
    ],
  },
  {
    heading: '17. Governing law',
    paragraphs: [
      'These terms are governed by the laws of India.',
    ],
  },
 
  {
    heading: '18. Contact us',
    paragraphs: [
      'If you have questions about these terms, contact us at:',
      'hanianasir0937@gmail.com',
      'anasbinashraf2000@gmail.com',
    ],
  },
]

export default function Terms() {
  return (
    <InfoLayout
      title="Terms & Conditions"
      updated="Last updated: 2 December 2026"
      sections={sections}
    />
  )
}
