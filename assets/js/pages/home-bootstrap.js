/**
 * Home page bootstrap: seed the catalogue keys in localStorage on first visit.
 * Extracted from an inline <script type="module"> block in home/index.html.
 */
import { DISCIPLINES, VIDEOS } from '../catalogue-data.js';

// Initialize catalogue data in localStorage if not present
if (!localStorage.getItem('continuum.catalogue.disciplines')) {
  localStorage.setItem('continuum.catalogue.disciplines', JSON.stringify(DISCIPLINES));
}
if (!localStorage.getItem('continuum.catalogue.videos')) {
  localStorage.setItem('continuum.catalogue.videos', JSON.stringify(VIDEOS));
}
