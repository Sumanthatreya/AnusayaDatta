import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from django.contrib.auth.models import User
from backend.models import Room

# ── Create staff user ──────────────────────────────────────────────
STAFF_USERNAME = 'admin'
STAFF_PASSWORD = 'anusuyadatta@2024'
STAFF_EMAIL    = 'newanusayadattalodge@gmail.com'

user, created = User.objects.get_or_create(username=STAFF_USERNAME)
user.set_password(STAFF_PASSWORD)
user.is_staff     = True
user.is_superuser = True
user.email        = STAFF_EMAIL
user.save()
print(f"{'Created' if created else 'Updated'} staff user: {STAFF_USERNAME} / {STAFF_PASSWORD}")

# ── Seed rooms ─────────────────────────────────────────────────────
# Clear existing rooms
Room.objects.all().delete()

# New room structure - 14 rooms total
# Suite Room: 2 person, 2 rooms
# Classic Room: 2 person, 2 rooms
# Executive Room: 4 person, 6 rooms
# Executive Family Room: varying capacity (3-5 person), 4 rooms

ROOMS = [
    # Suite Rooms (2 rooms, 2 person capacity)
    {'room_number': '301', 'room_type': Room.SUITE, 'capacity': 2, 'price_per_night': 3500, 'description': 'Suite Room with premium amenities, AC, WiFi, TV'},
    {'room_number': '302', 'room_type': Room.SUITE, 'capacity': 2, 'price_per_night': 3500, 'description': 'Suite Room with premium amenities, AC, WiFi, TV'},
    
    # Classic Rooms (2 rooms, 2 person capacity)
    {'room_number': '201', 'room_type': Room.CLASSIC, 'capacity': 2, 'price_per_night': 2500, 'description': 'Classic Room with AC, attached bathroom, WiFi, TV'},
    {'room_number': '202', 'room_type': Room.CLASSIC, 'capacity': 2, 'price_per_night': 2500, 'description': 'Classic Room with AC, attached bathroom, WiFi, TV'},
    
    # Executive Rooms (6 rooms, 4 person capacity)
    {'room_number': '101', 'room_type': Room.EXECUTIVE, 'capacity': 4, 'price_per_night': 4000, 'description': 'Executive Room with spacious layout, AC, WiFi, TV'},
    {'room_number': '102', 'room_type': Room.EXECUTIVE, 'capacity': 4, 'price_per_night': 4000, 'description': 'Executive Room with spacious layout, AC, WiFi, TV'},
    {'room_number': '103', 'room_type': Room.EXECUTIVE, 'capacity': 4, 'price_per_night': 4000, 'description': 'Executive Room with spacious layout, AC, WiFi, TV'},
    {'room_number': '104', 'room_type': Room.EXECUTIVE, 'capacity': 4, 'price_per_night': 4000, 'description': 'Executive Room with spacious layout, AC, WiFi, TV'},
    {'room_number': '105', 'room_type': Room.EXECUTIVE, 'capacity': 4, 'price_per_night': 4000, 'description': 'Executive Room with spacious layout, AC, WiFi, TV'},
    {'room_number': '106', 'room_type': Room.EXECUTIVE, 'capacity': 4, 'price_per_night': 4000, 'description': 'Executive Room with spacious layout, AC, WiFi, TV'},
    
    # Executive Family Rooms - varying capacity with different prices
    {'room_number': '107', 'room_type': Room.EXECUTIVE_FAMILY, 'capacity': 3, 'price_per_night': 4500, 'description': 'Executive Family Room for 3 guests, AC, WiFi, TV, ideal for small families'},
    {'room_number': '108', 'room_type': Room.EXECUTIVE_FAMILY, 'capacity': 4, 'price_per_night': 5000, 'description': 'Executive Family Room for 4 guests, AC, WiFi, TV, ideal for families'},
    {'room_number': '109', 'room_type': Room.EXECUTIVE_FAMILY, 'capacity': 5, 'price_per_night': 5500, 'description': 'Executive Family Room for 5 guests, AC, WiFi, TV, perfect for larger families'},
    {'room_number': '110', 'room_type': Room.EXECUTIVE_FAMILY, 'capacity': 5, 'price_per_night': 5500, 'description': 'Executive Family Room for 5 guests, AC, WiFi, TV, perfect for larger families'},
]

rooms = [Room(**r) for r in ROOMS]

Room.objects.bulk_create(rooms)

print(f'Created {len(rooms)} rooms:')
for r in rooms:
    print(f'  Room {r.room_number}: {r.get_room_type_display()} | {r.capacity} persons | ₹{r.price_per_night}/night')

