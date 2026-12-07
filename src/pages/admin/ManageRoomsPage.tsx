import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BedDouble, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog, EmptyState, ErrorState, TableSkeleton } from '../../components';
import { useToast } from '../../hooks';
import { adminService, hotelService, roomService } from '../../services';
import type { Hotel, Room } from '../../types';
import { extractApiErrorMessage } from '../../utils/apiError';
import { formatCurrency } from '../../utils/bookingMath';
import { parseStringList } from '../../utils/hotelFilters';

const roomFormSchema = z.object({
  hotelId: z.number().int().min(1, 'Please select a hotel.'),
  roomNumber: z.string().trim().min(1, 'Room number is required.'),
  roomType: z.string().trim().min(2, 'Room type is required.'),
  capacity: z.number().int().min(1, 'Capacity must be at least 1.').max(12),
  pricePerNight: z.number().positive('Price per night must be greater than 0.'),
  available: z.boolean(),
  facilitiesText: z.string().optional(),
});

type RoomFormValues = z.infer<typeof roomFormSchema>;

export function ManageRoomsPage() {
  const { showToast } = useToast();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [selectedHotelId, setSelectedHotelId] = useState<string>('ALL');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [roomToDelete, setRoomToDelete] = useState<Room | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: {
      hotelId: 0,
      roomNumber: '',
      roomType: 'DELUXE',
      capacity: 2,
      pricePerNight: 180,
      available: true,
      facilitiesText: 'Wi-Fi, Air Conditioning, Smart TV',
    },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const hotelList = await hotelService.getAllHotels();
      setHotels(hotelList);

      if (hotelList.length === 0) {
        setRooms([]);
        setLoading(false);
        return;
      }

      if (selectedHotelId === 'ALL') {
        const allRoomArrays = await Promise.all(
          hotelList.map(async (hotel) => {
            const list = await roomService.getRoomsByHotel(hotel.id);
            return list.map((room) => ({
              ...room,
              hotelId: room.hotelId ?? hotel.id,
              hotelName: room.hotelName ?? hotel.name,
            }));
          })
        );
        setRooms(allRoomArrays.flat());
      } else {
        const chosenHotel = hotelList.find((h) => String(h.id) === selectedHotelId);
        const list = await roomService.getRoomsByHotel(selectedHotelId);
        setRooms(
          list.map((room) => ({
            ...room,
            hotelId: room.hotelId ?? Number(selectedHotelId),
            hotelName: room.hotelName ?? chosenHotel?.name,
          }))
        );
      }
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Failed to load rooms inventory.');
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [selectedHotelId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const hotelNameMap = useMemo(() => {
    const map = new Map<number, string>();
    hotels.forEach((h) => map.set(h.id, h.name));
    return map;
  }, [hotels]);

  const openAddModal = () => {
    setEditingRoom(null);
    const defaultHotelId =
      selectedHotelId !== 'ALL' ? Number(selectedHotelId) : hotels[0]?.id ?? 0;
    reset({
      hotelId: defaultHotelId,
      roomNumber: '',
      roomType: 'DELUXE',
      capacity: 2,
      pricePerNight: 200,
      available: true,
      facilitiesText: 'Wi-Fi, King Bed, City View',
    });
    setModalOpen(true);
  };

  const openEditModal = (room: Room) => {
    setEditingRoom(room);
    reset({
      hotelId: room.hotelId,
      roomNumber: room.roomNumber,
      roomType: room.roomType,
      capacity: room.capacity,
      pricePerNight: room.pricePerNight,
      available: room.available,
      facilitiesText: parseStringList(room.facilities).join(', '),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: RoomFormValues) => {
    const payload = {
      hotelId: values.hotelId,
      roomNumber: values.roomNumber,
      roomType: values.roomType,
      capacity: values.capacity,
      pricePerNight: values.pricePerNight,
      available: values.available,
      facilities: parseStringList(values.facilitiesText),
    };

    try {
      if (editingRoom) {
        const updated = await adminService.updateRoom(editingRoom.id, payload);
        setRooms((prev) =>
          prev.map((r) =>
            r.id === editingRoom.id
              ? { ...updated, hotelName: hotelNameMap.get(updated.hotelId) }
              : r
          )
        );
        showToast({
          type: 'success',
          title: 'Room updated',
          description: `Room ${updated.roomNumber} has been saved.`,
        });
      } else {
        const created = await adminService.createRoom(payload);
        setRooms((prev) => [
          { ...created, hotelName: hotelNameMap.get(created.hotelId) },
          ...prev,
        ]);
        showToast({
          type: 'success',
          title: 'Room added',
          description: `Room ${created.roomNumber} has been added.`,
        });
      }
      setModalOpen(false);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Unable to save room.');
      showToast({
        type: 'error',
        title: 'Save failed',
        description: parsed.message,
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!roomToDelete) return;
    setDeleting(true);
    try {
      await adminService.deleteRoom(roomToDelete.id);
      setRooms((prev) => prev.filter((r) => r.id !== roomToDelete.id));
      showToast({
        type: 'success',
        title: 'Room deleted',
        description: `Room ${roomToDelete.roomNumber} has been removed.`,
      });
      setRoomToDelete(null);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Unable to delete room.');
      showToast({
        type: 'error',
        title: 'Delete failed',
        description: parsed.message,
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <label htmlFor="select-hotel-filter" className="text-sm font-medium text-slate-700">
            Hotel:
          </label>
          <select
            id="select-hotel-filter"
            value={selectedHotelId}
            onChange={(e) => setSelectedHotelId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="ALL">All Properties ({hotels.length})</option>
            {hotels.map((hotel) => (
              <option key={hotel.id} value={String(hotel.id)}>
                {hotel.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          disabled={hotels.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Room
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : error ? (
        <ErrorState
          title="Could not load rooms"
          message={error}
          onRetry={() => void loadData()}
        />
      ) : rooms.length === 0 ? (
        <EmptyState
          title="No rooms configured"
          description={
            hotels.length === 0
              ? 'Create a hotel property first before adding rooms.'
              : 'Add rooms with capacity, nightly rate, and availability status.'
          }
          icon={<BedDouble className="h-6 w-6" aria-hidden="true" />}
          action={
            hotels.length > 0 ? (
              <button
                type="button"
                onClick={openAddModal}
                className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
              >
                Add First Room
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
                  <th className="px-5 py-3.5">Room #</th>
                  <th className="px-5 py-3.5">Hotel</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5 text-right">Capacity</th>
                  <th className="px-5 py-3.5 text-right">Price / Night</th>
                  <th className="px-5 py-3.5">Availability</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rooms.map((room) => (
                  <tr key={room.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-navy-900">
                      {room.roomNumber}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {room.hotelName || hotelNameMap.get(room.hotelId) || `Hotel #${room.hotelId}`}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{room.roomType}</td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                      {room.capacity} guests
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-navy-900 tabular-nums">
                      {formatCurrency(room.pricePerNight)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                          room.available
                            ? 'border-teal-200 bg-teal-50 text-teal-800'
                            : 'border-rose-200 bg-rose-50 text-rose-800'
                        }`}
                      >
                        {room.available ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(room)}
                          aria-label={`Edit Room ${room.roomNumber}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setRoomToDelete(room)}
                          aria-label={`Delete Room ${room.roomNumber}`}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Room Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 id="room-modal-title" className="text-lg font-semibold text-navy-900">
                {editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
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
                <label htmlFor="room-hotel" className="block text-sm font-medium text-slate-700">
                  Hotel
                </label>
                <select
                  id="room-hotel"
                  {...register('hotelId', { valueAsNumber: true })}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  {hotels.map((hotel) => (
                    <option key={hotel.id} value={hotel.id}>
                      {hotel.name}
                    </option>
                  ))}
                </select>
                {errors.hotelId && (
                  <p className="mt-1 text-xs text-rose-600">{errors.hotelId.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="room-number" className="block text-sm font-medium text-slate-700">
                    Room Number
                  </label>
                  <input
                    id="room-number"
                    type="text"
                    placeholder="304"
                    {...register('roomNumber')}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-teal-600 focus:outline-none"
                  />
                  {errors.roomNumber && (
                    <p className="mt-1 text-xs text-rose-600">{errors.roomNumber.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="room-type" className="block text-sm font-medium text-slate-700">
                    Room Type
                  </label>
                  <select
                    id="room-type"
                    {...register('roomType')}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  >
                    <option value="STANDARD">STANDARD</option>
                    <option value="DELUXE">DELUXE</option>
                    <option value="SUITE">SUITE</option>
                    <option value="PENTHOUSE">PENTHOUSE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="room-capacity" className="block text-sm font-medium text-slate-700">
                    Capacity (Guests)
                  </label>
                  <input
                    id="room-capacity"
                    type="number"
                    min="1"
                    max="12"
                    {...register('capacity', { valueAsNumber: true })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                  />
                  {errors.capacity && (
                    <p className="mt-1 text-xs text-rose-600">{errors.capacity.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="room-price" className="block text-sm font-medium text-slate-700">
                    Price Per Night ($)
                  </label>
                  <input
                    id="room-price"
                    type="number"
                    step="0.01"
                    min="1"
                    {...register('pricePerNight', { valueAsNumber: true })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                  />
                  {errors.pricePerNight && (
                    <p className="mt-1 text-xs text-rose-600">{errors.pricePerNight.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="room-facilities"
                  className="block text-sm font-medium text-slate-700"
                >
                  Facilities (comma-separated)
                </label>
                <input
                  id="room-facilities"
                  type="text"
                  placeholder="Wi-Fi, Balcony, Espresso Machine"
                  {...register('facilitiesText')}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  {...register('available')}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
                />
                Room is available for booking
              </label>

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
                  {isSubmitting ? 'Saving...' : editingRoom ? 'Save Changes' : 'Create Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(roomToDelete)}
        title={`Delete Room ${roomToDelete?.roomNumber ?? ''}?`}
        description="This room will be removed from the hotel's bookable inventory."
        confirmLabel="Delete Room"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setRoomToDelete(null)}
      />
    </div>
  );
}
