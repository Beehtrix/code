// @ts-nocheck
// Thumbnails of attached images: in the composer before sending (with a remove button) and in the sent message (ADR-141).
import { useRef, useState } from 'react'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Lightbox } from '@astryxdesign/core/Lightbox'
import { Text } from '@astryxdesign/core/Text'
import { Thumbnail } from '@astryxdesign/core/Thumbnail'
import { bytesOf, dataUrl, sentFor, sizeLabel, splitAttached } from './images'

// Opens one image over the page. Esc and the backdrop close it; focus goes back to the thumbnail that opened it.
function useViewer() {
  const [at, setAt] = useState(-1)
  const from = useRef(null)
  return {
    at,
    open: (i, e) => { from.current = e?.currentTarget ?? document.activeElement; setAt(i) },
    close: () => { setAt(-1); const el = from.current; setTimeout(() => el?.isConnected && el.focus?.(), 0) },
  }
}

const View = ({ viewer, images }) => (
  <Lightbox isOpen={viewer.at >= 0} onOpenChange={(o) => !o && viewer.close()} index={Math.max(0, viewer.at)} onIndexChange={(i) => viewer.open(i)} hasZoom media={images.map((i) => ({ src: dataUrl(i), alt: `Attached image ${i.name}`, caption: i.name }))} />
)

/** What is about to be sent: a thumbnail per image with its name and size, and a remove button. */
export function ComposerImages({ images, onRemove }) {
  const viewer = useViewer()
  if (!images.length) return null
  return (
    <>
      <HStack gap={2} wrap="wrap" role="list" aria-label="Attached images">
        {images.map((img, i) => (
          <VStack key={img.name} gap={1} role="listitem" className="fl-thumb">
            <Thumbnail src={dataUrl(img)} alt={`Attached image ${img.name}`} label={img.name} showRemoveOn="always" onRemove={() => onRemove(img.name)} onClick={(e) => viewer.open(i, e)} />
            <Text type="supporting" color="secondary" className="fl-thumb-name">{img.name} · {sizeLabel(bytesOf(img.base64))}</Text>
          </VStack>
        ))}
      </HStack>
      <View viewer={viewer} images={images} />
    </>
  )
}

/** The words of a sent message, and under them its images as thumbnails (the names only when the bytes are gone). */
export function MessageBody({ text }) {
  const viewer = useViewer()
  const { words, names } = splitAttached(text)
  const have = sentFor(text)
  if (!names.length) return text
  const gone = names.filter((n) => !have.some((i) => i.name === n))
  return (
    <>
      {words}
      <HStack gap={2} wrap="wrap" className="fl-sent-images">
        {have.map((img, i) => <Thumbnail key={img.name} src={dataUrl(img)} alt={`Attached image ${img.name}`} label={img.name} onClick={(e) => viewer.open(i, e)} />)}
        {gone.map((n) => <Text key={n} type="supporting" color="secondary">Image {n} (not kept after a restart)</Text>)}
      </HStack>
      <View viewer={viewer} images={have} />
    </>
  )
}
