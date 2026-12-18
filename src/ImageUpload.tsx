import { useId } from 'react';
import { imageTypes } from '../shared/media';

export function ImageUpload({ busy, progress }: { busy: boolean; progress: number | null }) {
  const id = useId();
  return <>
    <label htmlFor={id}>Evidence image</label>
    <input id={id} name="image" type="file" accept={imageTypes.join(',')} aria-describedby={id + '-hint'} required />
    <small id={id + '-hint'}>JPEG, PNG, or WebP. Up to 5 MiB.</small>
    {busy && <div className="upload-progress">
      <progress aria-label="Evidence upload progress" max={100} value={progress ?? undefined} />
      {progress !== null && <span aria-hidden="true">{progress}%</span>}
    </div>}
  </>;
}
