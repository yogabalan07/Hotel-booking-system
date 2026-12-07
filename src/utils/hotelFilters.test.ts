import test from 'node:test';
import assert from 'node:assert/strict';
import type { Hotel } from '../types';
import {
  parseStringList,
  getStartingPrice,
  filterAndSortHotels,
} from './hotelFilters';

const sampleHotels: Hotel[] = [
  {
    id: 1,
    name: 'Harborview Grand',
    location: 'Seattle, WA',
    description: 'Waterfront hotel.',
    amenities: ['Wi-Fi', 'Spa'],
    rating: 4.8,
    startingPrice: 280,
    rooms: [
      {
        id: 11,
        hotelId: 1,
        roomNumber: '101',
        roomType: 'DELUXE',
        capacity: 2,
        pricePerNight: 280,
        available: true,
      },
    ],
  },
  {
    id: 2,
    name: 'Cedar Inn',
    location: 'Portland, OR',
    description: 'Boutique stay.',
    amenities: 'Wi-Fi, Breakfast',
    rating: 4.2,
    rooms: [
      {
        id: 21,
        hotelId: 2,
        roomNumber: '201',
        roomType: 'STANDARD',
        capacity: 2,
        pricePerNight: 150,
        available: true,
      },
    ],
  },
];

test('parseStringList handles arrays and comma-separated strings', () => {
  assert.deepEqual(parseStringList(['Wi-Fi', ' Pool ']), ['Wi-Fi', 'Pool']);
  assert.deepEqual(parseStringList('Wi-Fi, Breakfast, Gym'), ['Wi-Fi', 'Breakfast', 'Gym']);
  assert.deepEqual(parseStringList(undefined), []);
});

test('getStartingPrice derives minimum room rate if startingPrice is omitted', () => {
  assert.equal(getStartingPrice(sampleHotels[0]), 280);
  assert.equal(getStartingPrice(sampleHotels[1]), 150);
});

test('filterAndSortHotels filters by location, price, rating, roomType and sorts', () => {
  const byPriceAsc = filterAndSortHotels(sampleHotels, {
    location: '',
    sortBy: 'price-asc',
  });
  assert.deepEqual(
    byPriceAsc.map((h) => h.id),
    [2, 1]
  );

  const filteredByRating = filterAndSortHotels(sampleHotels, {
    location: '',
    minRating: 4.5,
    sortBy: 'recommended',
  });
  assert.deepEqual(
    filteredByRating.map((h) => h.id),
    [1]
  );

  const filteredByRoomType = filterAndSortHotels(sampleHotels, {
    location: '',
    roomType: 'STANDARD',
    sortBy: 'recommended',
  });
  assert.deepEqual(
    filteredByRoomType.map((h) => h.id),
    [2]
  );
});
