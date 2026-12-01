// /og/cv.png (T097; FR-005): the CV's share image, from the approved files in data/cv/. Injected by
// integration.ts only when data/cv/page.yaml exists, as /cv/ is. The card is og/card.ts.
import { loadCv } from '../data/cv.ts';
import { CvStore } from '../data/store/index.ts';
import { cvOgEndpoint } from './card.ts';

export const GET = cvOgEndpoint(() => loadCv(new CvStore()), '/og/cv.png');
