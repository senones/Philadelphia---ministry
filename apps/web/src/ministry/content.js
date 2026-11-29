import structure from './content/structure.json';
import settings from './content/site.json';
import media from './content/assets.json';
import documentData from './content/documents.json';
import donationData from './content/donations.json';
import { buildContent } from './content-model';

const pageFiles = import.meta.glob('./content/pages/*.json', { eager: true, import: 'default' });
const labelFiles = import.meta.glob('./content/ui/*.json', { eager: true, import: 'default' });
const galleryFiles = import.meta.glob('./content/galleries/*.json', { eager: true, import: 'default' });
const videoFiles = import.meta.glob('./content/videos/*.json', { eager: true, import: 'default' });
const keyedFiles = files => Object.fromEntries(Object.entries(files).map(([path, data]) => [path.split('/').pop().replace(/\.json$/, ''), data]));

export const text = (de, en, el, ar) => ({ de, en, el, ar });
export const { languages, allPages, pages, legalPages, ui, site, assets, documents, donations } = buildContent({
  structure,
  translations: keyedFiles(pageFiles),
  labels: keyedFiles(labelFiles),
  settings,
  media,
  documentData,
  donationData,
  galleries: keyedFiles(galleryFiles),
  videoData: keyedFiles(videoFiles),
});
