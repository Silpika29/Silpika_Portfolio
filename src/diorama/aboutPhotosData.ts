export interface AboutGalleryPhoto {
  id: number;
  src: string;
  caption: string;
  alt: string;
  wall: 'Childhood' | 'Me' | 'Research' | 'Leadership';
  width: number;
  height: number;
  aspect: number;
}

/**
 * Exact 7 user-provided photos in public/photos/ (unedited),
 * matched strictly to their natural aspect ratios so no heads or text are cropped.
 */
export const ABOUT_GALLERY_PHOTOS: AboutGalleryPhoto[] = [
  {
    id: 1,
    src: '/photos/photo1.jpg',
    caption: "Hi, I'm Silpika",
    alt: 'Silpika Jattimyni smiling in a black blazer against tropical foliage',
    wall: 'Me',
    width: 800,
    height: 804,
    aspect: 800 / 804,
  },
  {
    id: 2,
    src: '/photos/photo2.jpg',
    caption: 'At the club inauguration',
    alt: 'Silpika receiving a badge on stage during the club inauguration ceremony',
    wall: 'Leadership',
    width: 480,
    height: 392,
    aspect: 480 / 392,
  },
  {
    id: 3,
    src: '/photos/photo3.jpg',
    caption: 'AI Innovation Exchange and GLITCH Club inauguration',
    alt: 'Banner collage of the Panimalar Engineering College AI Innovation Exchange Club and GLITCH Club inauguration ceremony',
    wall: 'Leadership',
    width: 1280,
    height: 720,
    aspect: 1280 / 720,
  },
  {
    id: 4,
    src: '/photos/photo4.jpg',
    caption: 'On campus',
    alt: 'Silpika wearing a lavender shirt and college ID lanyard leaning against a sunny campus balcony',
    wall: 'Me',
    width: 480,
    height: 493,
    aspect: 480 / 493,
  },
  {
    id: 5,
    src: '/photos/photo5.jpg',
    caption: 'Individual Athletic Sub-Junior Girls Champion, 2015-16',
    alt: 'Gold trophy engraved Bharatiya Vidya Bhavan S.V. Vidyalaya Tirupati Individual Athletic Sub-Junior Girls Champion 2015-16',
    wall: 'Childhood',
    width: 800,
    height: 1066,
    aspect: 800 / 1066,
  },
  {
    id: 6,
    src: '/photos/photo6.jpg',
    caption: 'At NARL, where I interned',
    alt: 'Silpika standing beside the National Atmospheric Research Laboratory (NARL), Department of Space, Gadanki entrance sign',
    wall: 'Research',
    width: 1280,
    height: 553,
    aspect: 1280 / 553,
  },
  {
    id: 7,
    src: '/photos/photo7.jpg',
    caption: 'Illustration: beside the Rayleigh Doppler Lidar',
    alt: 'Stylized illustration of Silpika standing beside the Rayleigh Doppler Lidar instrument and display board',
    wall: 'Research',
    width: 480,
    height: 720,
    aspect: 480 / 720,
  },
];
