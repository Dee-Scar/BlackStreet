/* Live identity verification helpers shared by the mobile and desktop KYC steps. */

const KEY = 'bs-kyc'
const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Record<string, string> } catch { return {} } }

/** Uploads the ID document photo privately (Storage kyc/{uid}/…, server-read only). Returns the storage path. */
export async function uploadKycDoc(file: File): Promise<string> {
  const { accountApi } = await import('@/lib/api')
  const blob = await downscale(file, 1600)
  const { path } = await accountApi.uploadFile(blob, file.name.replace(/\.\w+$/, '') + '.jpg', 'kyc')
  return path
}

/** Grabs the current video frame as a JPEG data URL (for selfie match). */
export function captureFrame(video: HTMLVideoElement | null, max = 640): string | undefined {
  if (!video || !video.videoWidth) return undefined
  const scale = Math.min(1, max / Math.max(video.videoWidth, video.videoHeight))
  const c = document.createElement('canvas')
  c.width = Math.round(video.videoWidth * scale); c.height = Math.round(video.videoHeight * scale)
  c.getContext('2d')!.drawImage(video, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.85)
}

export type KycResult = { status: 'approved' | 'review' | 'rejected'; reason?: string }

/** Sends everything collected in the steps (sessionStorage) plus the selfie to the server check. */
export async function submitKycLive(selfie?: string): Promise<KycResult> {
  const { accountApi, errMsg } = await import('@/lib/api')
  const d = load()
  try {
    // Mobile saves doc + idNumber; desktop collects a BVN on the details step and the document photo as backup.
    const idType = d.doc && d.doc !== 'pp' ? d.doc : d.bvn ? 'bvn' : d.doc === 'pp' ? 'passport' : 'nin'
    const idNumber = (d.idNumber || (idType === 'bvn' ? d.bvn : '') || '').replace(/\D/g, '')
    const address = d.address || [d.street, d.city, d.state].filter(Boolean).join(', ')
    const r = await accountApi.submitKyc({ first: d.first, last: d.last, dob: d.dob, country: d.country || d.nat, address, idType, idNumber, docPath: d.docPath, selfie })
    if (r.status !== 'rejected') sessionStorage.removeItem(KEY)
    return r
  } catch (e) {
    return { status: 'rejected', reason: errMsg(e) }
  }
}

async function downscale(file: File, max: number): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    return await new Promise((res) => c.toBlob((b) => res(b ?? file), 'image/jpeg', 0.88))
  } catch { return file }
}
