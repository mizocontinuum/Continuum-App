/**
 * Home page bootstrap: ensure clean catalogue storage keys exist in localStorage.
 */
import { DISCIPLINES, VIDEOS } from '../catalogue-data.js';

if (!localStorage.getItem('continuum.catalogue.blank_v1')) {
  localStorage.setItem('continuum.catalogue.categories', JSON.stringify(DISCIPLINES));
  localStorage.setItem('continuum.catalogue.disciplines', JSON.stringify(DISCIPLINES));
  localStorage.setItem('continuum.catalogue.videos', JSON.stringify(VIDEOS));
  localStorage.setItem('continuum.favorites', JSON.stringify([]));
  localStorage.setItem('continuum.progress', JSON.stringify({}));
  localStorage.removeItem('continueWatching');
  localStorage.removeItem('myList');
  localStorage.setItem('continuum.catalogue.blank_v1', '1');
} else {
  if (!localStorage.getItem('continuum.catalogue.categories')) {
    localStorage.setItem('continuum.catalogue.categories', JSON.stringify(DISCIPLINES));
  }
  if (!localStorage.getItem('continuum.catalogue.disciplines')) {
    localStorage.setItem('continuum.catalogue.disciplines', JSON.stringify(DISCIPLINES));
  }
  if (!localStorage.getItem('continuum.catalogue.videos')) {
    localStorage.setItem('continuum.catalogue.videos', JSON.stringify(VIDEOS));
  }
}
