import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  HotelImage,
  TableSkeleton,
} from '../../components';
import { useToast } from '../../hooks';
import { adminService, hotelService } from '../../services';
import type { Hotel } from '../../types';
import { extractApiErrorMessage } from '../../utils/apiError';
import { parseStringList } from '../../utils/hotelFilters';

const hotelFormSchema = z.object({
  name: z.string().trim().min(2, 'Hotel name is required.'),
  location: z.string().trim().min(2, 'Location is required.'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.'),
  amenitiesText: z.string().trim().min(2, 'Provide at least one amenity (comma-separated).'),
  imageUrl: z
    .string()
    .trim()
    .refine((val) => val === '' || /^https?:\/\/.+|^\/.+/.test(val), {
      message: 'Provide a valid image URL (https://... or /...).',
    }),
  rating: z.number().min(0).max(5).optional(),
});

type HotelFormValues = z.infer<typeof hotelFormSchema>;

export function ManageHotelsPage() {
  const { showToast } = useToast();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHotel, setEditingHotel] = useState<Hotel | null>(null);
  const [hotelToDelete, setHotelToDelete] = useState<Hotel | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<HotelFormValues>({
    resolver: zodResolver(hotelFormSchema),
    defaultValues: {
      name: '',
      location: '',
      description: '',
      amenitiesText: '',
      imageUrl: '',
      rating: 4.5,
    },
  });

  const loadHotels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await hotelService.getAllHotels();
      setHotels(data);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Failed to load hotels.');
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHotels();
  }, [loadHotels]);

  const openAddModal = () => {
    setEditingHotel(null);
    reset({
      name: '',
      location: '',
      description: '',
      amenitiesText: 'Wi-Fi, Breakfast, Pool',
      imageUrl: '',
      rating: 4.5,
    });
    setModalOpen(true);
  };

  const openEditModal = (hotel: Hotel) => {
    setEditingHotel(hotel);
    reset({
      name: hotel.name,
      location: hotel.location,
      description: hotel.description,
      amenitiesText: parseStringList(hotel.amenities).join(', '),
      imageUrl: hotel.imageUrl || '',
      rating: hotel.rating ?? 4.5,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: HotelFormValues) => {
    const payload = {
      name: values.name,
      location: values.location,
      description: values.description,
      amenities: parseStringList(values.amenitiesText),
      imageUrl: values.imageUrl,
      rating: values.rating,
    };

    try {
      if (editingHotel) {
        const updated = await adminService.updateHotel(editingHotel.id, payload);
        setHotels((prev) => prev.map((h) => (h.id === editingHotel.id ? updated : h)));
        showToast({
          type: 'success',
          title: 'Hotel updated',
          description: `${updated.name} changes have been saved.`,
        });
      } else {
        const created = await adminService.createHotel(payload);
        setHotels((prev) => [created, ...prev]);
        showToast({
          type: 'success',
          title: 'Hotel added',
          description: `${created.name} is now listed in the catalog.`,
        });
      }
      setModalOpen(false);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Unable to save hotel.');
      showToast({
        type: 'error',
        title: 'Save failed',
        description: parsed.message,
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!hotelToDelete) return;
    setDeleting(true);
    try {
      await adminService.deleteHotel(hotelToDelete.id);
      setHotels((prev) => prev.filter((h) => h.id !== hotelToDelete.id));
      showToast({
        type: 'success',
        title: 'Hotel deleted',
        description: `${hotelToDelete.name} has been removed.`,
      });
      setHotelToDelete(null);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Unable to delete hotel.');
      showToast({
        type: 'error',
        title: 'Delete failed',
        description: parsed.message,
      });
    } finally {
      setDeleting(false);
    }
  };

  const filteredHotels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return hotels;
    return hotels.filter(
      (h) => h.name.toLowerCase().includes(q) || h.location.toLowerCase().includes(q)
    );
  }, [hotels, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search hotels by name or city..."
            aria-label="Search hotels"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Hotel
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} columns={5} />
      ) : error ? (
        <ErrorState
          title="Could not load hotels"
          message={error}
          onRetry={() => void loadHotels()}
        />
      ) : filteredHotels.length === 0 ? (
        <EmptyState
          title="No hotels found"
          description={
            searchQuery
              ? 'No properties match your search query.'
              : 'Add your first hotel property to start listing rooms.'
          }
          icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
          action={
            !searchQuery ? (
              <button
                type="button"
                onClick={openAddModal}
                className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
              >
                Add First Hotel
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Property</th>
                  <th className="px-5 py-3.5">Location</th>
                  <th className="px-5 py-3.5">Amenities</th>
                  <th className="px-5 py-3.5 text-right">Rating</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHotels.map((hotel) => {
                  const amenities = parseStringList(hotel.amenities);
                  return (
                    <tr key={hotel.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-16 shrink-0 overflow-hidden rounded-md bg-slate-100">
                            <HotelImage src={hotel.imageUrl} alt={hotel.name} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-navy-900">{hotel.name}</p>
                            <p className="max-w-xs truncate text-xs text-slate-500">
                              {hotel.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-700">{hotel.location}</td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {amenities.slice(0, 3).join(' · ') || '—'}
                      </td>
                      <td className="px-5 py-4 text-right font-medium text-navy-900 tabular-nums">
                        {typeof hotel.rating === 'number' ? hotel.rating.toFixed(1) : '—'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(hotel)}
                            aria-label={`Edit ${hotel.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setHotelToDelete(hotel)}
                            aria-label={`Delete ${hotel.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hotel-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 id="hotel-modal-title" className="text-lg font-semibold text-navy-900">
                {editingHotel ? `Edit ${editingHotel.name}` : 'Add New Hotel'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="hotel-name" className="block text-sm font-medium text-slate-700">
                  Hotel Name
                </label>
                <input
                  id="hotel-name"
                  type="text"
                  {...register('name')}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="hotel-location"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Location
                  </label>
                  <input
                    id="hotel-location"
                    type="text"
                    placeholder="City, Country"
                    {...register('location')}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  />
                  {errors.location && (
                    <p className="mt-1 text-xs text-rose-600">{errors.location.message}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="hotel-rating"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Rating (0–5)
                  </label>
                  <input
                    id="hotel-rating"
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    {...register('rating', {
                      setValueAs: (v) => (v === '' || v === undefined ? undefined : Number(v)),
                    })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="hotel-description"
                  className="block text-sm font-medium text-slate-700"
                >
                  Description
                </label>
                <textarea
                  id="hotel-description"
                  rows={3}
                  {...register('description')}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="hotel-amenities"
                  className="block text-sm font-medium text-slate-700"
                >
                  Amenities (comma-separated)
                </label>
                <input
                  id="hotel-amenities"
                  type="text"
                  placeholder="Wi-Fi, Rooftop Pool, Spa, Breakfast"
                  {...register('amenitiesText')}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                {errors.amenitiesText && (
                  <p className="mt-1 text-xs text-rose-600">{errors.amenitiesText.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="hotel-image"
                  className="block text-sm font-medium text-slate-700"
                >
                  Image URL
                </label>
                <input
                  id="hotel-image"
                  type="url"
                  placeholder="https://example.com/hotel.jpg"
                  {...register('imageUrl')}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                {errors.imageUrl && (
                  <p className="mt-1 text-xs text-rose-600">{errors.imageUrl.message}</p>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {isSubmitting ? 'Saving...' : editingHotel ? 'Save Changes' : 'Create Hotel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(hotelToDelete)}
        title={`Delete ${hotelToDelete?.name ?? 'hotel'}?`}
        description="Deleting this hotel will permanently remove it and may affect associated room listings."
        confirmLabel="Delete Hotel"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setHotelToDelete(null)}
      />
    </div>
  );
}
