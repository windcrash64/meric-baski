import { getImage } from 'astro:assets';
import flatbed from '../assets/renders/flatbed-uv/cutout/light/flatbed-uv-hero.png';
import hybrid from '../assets/renders/roll-uv/cutout/light/roll-uv-hero.png';
import roll from '../assets/renders/eco-solvent/cutout/light/eco-solvent-hero.png';
import dtf from '../assets/renders/dtf/cutout/light/dtf-hero.png';

export const studios = [
  { family:'uv-flatbed', art:flatbed, glb:'mf-2513-r8', tr:'Levha malzeme sabit tablaya yerleşir. Baskı kafası yüzey boyunca hareket eder.', en:'Sheet material rests on a stationary bed while the printhead travels across its surface.' },
  { family:'uv-hybrid', art:hybrid, glb:'mh-3200-r12', tr:'Rulo ve levha işleri aynı baskı hattında yürütülür.', en:'Roll and sheet jobs share a single print path.' },
  { family:'eco-solvent', art:roll, glb:'ms-1802-e4', tr:'Folyo ve branda, baskı kafasının altından rulo halinde ilerler.', en:'Vinyl and banner media feed from a roll under the printhead.' },
  { family:'dtf', art:dtf, glb:'md-600-a4', tr:'Desen önce filme basılır, ardından ısı ve basınçla kumaşa aktarılır.', en:'Artwork is printed on film, then transferred to fabric using heat and pressure.' },
] as const;

export async function studioImage(art: ImageMetadata) {
  const [small, large] = await Promise.all([640,1280].map(width => getImage({src:art, width, format:'webp', quality:85})));
  return { image:large.src, srcset:small.src + ' 640w, ' + large.src + ' 1280w' };
}
