import { normalizeImageFile } from '../../../shared/utils/imageNormalize';

export function GalleryPicker({ onSelect }) {
  async function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const normalized = await normalizeImageFile(file);
    onSelect(normalized);
  }

  return (
    <label style={{ display: 'block', marginTop: 10 }}>
      <span>Subir foto desde galería o archivo: </span>
      <input type="file" accept="image/*" onChange={handleChange} />
    </label>
  );
}