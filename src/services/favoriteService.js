import api from './api';

export const favoriteService = {
  getFavorites: () => api.get('/favorites'),
  toggleFavorite: (concertId) => api.post('/favorites/toggle', { concert_id: concertId }),
};
