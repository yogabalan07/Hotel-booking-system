export const STATIC_ASSETS = {
  heroResort: '/src/assets/images/hero_stayease_resort_1796628063879.jpg',
  fallbackHotel: '/src/assets/images/hotel_fallback_suite_1796628064902.jpg',
  destinations: [
    {
      id: 'kyoto',
      name: 'Kyoto',
      region: 'Japan',
      tagline: 'Cedar courtyards & temple-side sanctuaries',
      imageUrl: '/src/assets/images/dest_kyoto_ryokan_1796628063925.jpg',
    },
    {
      id: 'amalfi',
      name: 'Amalfi Coast',
      region: 'Italy',
      tagline: 'Cliffside terraces overlooking the Tyrrhenian Sea',
      imageUrl: '/src/assets/images/dest_amalfi_cliffside_1796628064135.jpg',
    },
    {
      id: 'zermatt',
      name: 'Swiss Alps',
      region: 'Switzerland',
      tagline: 'High-altitude timber lodges & alpine spas',
      imageUrl: '/src/assets/images/dest_swiss_alpine_1796628064625.jpg',
    },
    {
      id: 'marrakech',
      name: 'Marrakech',
      region: 'Morocco',
      tagline: 'Sunlit sandstone riads & calm reflection pools',
      imageUrl: '/src/assets/images/dest_marrakech_courtyard_1796628064988.jpg',
    },
  ],
} as const;
