import { formatFileSize } from '../utils/attachments'
import type { Attachment } from '../types/message'
import VoiceNotePlayer from './VoiceNotePlayer'
import styles from '../styles/components/AttachmentList.module.css'

interface AttachmentListProps {
  attachments: Attachment[]
}

export default function AttachmentList({ attachments }: AttachmentListProps) {
  return (
    <div className={styles.list}>
      {attachments.map((file) => {
        if (file.kind === 'audio') {
          return (
            <VoiceNotePlayer
              key={file.url}
              url={file.url}
              duration={file.duration ?? 0}
              waveform={file.waveform}
            />
          )
        }

        if (file.kind === 'image') {
          return (
            <a
              key={file.url}
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.imageLink}
            >
              <img className={styles.image} src={file.url} alt={file.fileName} loading="lazy" />
            </a>
          )
        }

        return (
          <a
            key={file.url}
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.pdf}
          >
            <span className={styles.pdfBadge}>PDF</span>
            <span className={styles.pdfName}>{file.fileName}</span>
            <span className={styles.pdfSize}>{formatFileSize(file.size)}</span>
          </a>
        )
      })}
    </div>
  )
}