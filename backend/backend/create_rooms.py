import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from backend.models import Room

# Clear existing rooms
Room.objects.all().delete()

# Create 16 AC rooms with same price
rooms = []
for i in range(1, 17):
    room_number = str(100 + i)  # Room numbers: 101-116
    rooms.append(Room(
        room_number=room_number,
        price_per_night=2000,
        capacity=2,
        description='AC Room with attached bathroom, TV, and WiFi'
    ))

Room.objects.bulk_create(rooms)
print(f'Created {len(rooms)} AC rooms successfully! (Rooms 101-116)')
