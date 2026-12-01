export type GalleryStyle = 'coupe' | 'barbe' | 'rasage' | 'soin'

export type GalleryPhoto = {
  id: string
  src: string
  srcset: string
  width: number
  height: number
  alt: string
  styles: GalleryStyle[]
}

export const galleryFilters: { id: GalleryStyle | 'all'; label: string }[] = [
  { id: 'all', label: 'Tout voir' },
  { id: 'coupe', label: 'Coupes' },
  { id: 'barbe', label: 'Barbes' },
  { id: 'rasage', label: 'Rasage' },
  { id: 'soin', label: 'Soins' }
]

// Aucune réalisation n'est écrite dans le code : la section « Nos réalisations » n'apparaît que lorsque le gérant ajoute des photos dans l'admin.
export const galleryPhotos: GalleryPhoto[] = []
