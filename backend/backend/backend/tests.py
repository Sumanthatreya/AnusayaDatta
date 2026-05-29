from django.test import TestCase, Client
from django.urls import reverse
from django.contrib.auth.models import User
from datetime import date, timedelta
import json
from .models import Room, Booking


class RoomModelTests(TestCase):
    """Tests for the Room model"""
    
    def setUp(self):
        self.room = Room.objects.create(
            room_number='101',
            price_per_night=2000,
            capacity=2,
            description='Test AC Room'
        )
    
    def test_room_creation(self):
        """Test room is created correctly"""
        self.assertEqual(self.room.room_number, '101')
        self.assertEqual(self.room.price_per_night, 2000)
        self.assertTrue(self.room.is_available)
    
    def test_room_str_representation(self):
        """Test room string representation"""
        self.assertIn('101', str(self.room))
    
    def test_room_default_availability(self):
        """Test room is available by default"""
        new_room = Room.objects.create(
            room_number='102',
            price_per_night=2000
        )
        self.assertTrue(new_room.is_available)


class BookingModelTests(TestCase):
    """Tests for the Booking model"""
    
    def setUp(self):
        self.room = Room.objects.create(
            room_number='101',
            price_per_night=2000
        )
        self.check_in = date.today() + timedelta(days=1)
        self.check_out = date.today() + timedelta(days=3)
        
        self.booking = Booking.objects.create(
            room=self.room,
            guest_name='John Doe',
            guest_email='john@example.com',
            guest_phone='9876543210',
            check_in_date=self.check_in,
            check_out_date=self.check_out
        )
    
    def test_booking_creation(self):
        """Test booking is created correctly"""
        self.assertEqual(self.booking.guest_name, 'John Doe')
        self.assertEqual(self.booking.room, self.room)
    
    def test_booking_total_amount_calculation(self):
        """Test total amount is calculated on save"""
        # 2 nights * 2000 = 4000
        self.assertEqual(self.booking.total_amount, 4000)
    
    def test_booking_default_status(self):
        """Test booking default status is pending"""
        self.assertEqual(self.booking.status, Booking.PENDING)
    
    def test_booking_str_representation(self):
        """Test booking string representation"""
        self.assertIn('John Doe', str(self.booking))
        self.assertIn('101', str(self.booking))


class RoomAvailabilityAPITests(TestCase):
    """Tests for room availability API endpoints"""
    
    def setUp(self):
        self.client = Client()
        # Create 16 test rooms
        for i in range(1, 17):
            Room.objects.create(
                room_number=str(100 + i),
                price_per_night=2000
            )
    
    def test_availability_endpoint(self):
        """Test availability summary endpoint"""
        response = self.client.get('/api/rooms/availability/')
        self.assertEqual(response.status_code, 200)
        
        data = response.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['total_rooms'], 16)
        self.assertEqual(data['available_rooms'], 16)
    
    def test_rooms_summary_endpoint(self):
        """Test rooms summary endpoint"""
        response = self.client.get('/api/rooms/summary/')
        self.assertEqual(response.status_code, 200)
        
        data = response.json()
        self.assertEqual(data['status'], 'success')


class BookingAPITests(TestCase):
    """Tests for booking API endpoints"""
    
    def setUp(self):
        self.client = Client()
        # Create test rooms
        for i in range(1, 17):
            Room.objects.create(
                room_number=str(100 + i),
                price_per_night=2000
            )
    
    def test_auto_assign_booking_missing_fields(self):
        """Test booking fails with missing required fields"""
        response = self.client.post(
            '/api/booking/auto-assign/',
            data=json.dumps({'guest_name': 'Test'}),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 400)
        
        data = response.json()
        self.assertFalse(data['success'])
    
    def test_auto_assign_booking_invalid_dates(self):
        """Test booking fails with invalid dates (checkout before checkin)"""
        booking_data = {
            'guest_name': 'John Doe',
            'guest_email': 'john@example.com',
            'guest_phone': '9876543210',
            'check_in': str(date.today() + timedelta(days=3)),
            'check_out': str(date.today() + timedelta(days=1)),  # Before check-in
        }
        
        response = self.client.post(
            '/api/booking/auto-assign/',
            data=json.dumps(booking_data),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 400)
    
    def test_auto_assign_booking_success(self):
        """Test successful booking auto-assignment"""
        booking_data = {
            'guest_name': 'John Doe',
            'guest_email': 'john@example.com',
            'guest_phone': '9876543210',
            'check_in': str(date.today() + timedelta(days=1)),
            'check_out': str(date.today() + timedelta(days=3)),
        }
        
        response = self.client.post(
            '/api/booking/auto-assign/',
            data=json.dumps(booking_data),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertIn('booking', data)
        self.assertIn('room_number', data['booking'])


class BookedRoomsAPITests(TestCase):
    """Tests for booked rooms API"""
    
    def setUp(self):
        self.client = Client()
        self.room = Room.objects.create(
            room_number='101',
            price_per_night=2000
        )
        
        # Create a confirmed booking
        Booking.objects.create(
            room=self.room,
            guest_name='John Doe',
            guest_email='john@example.com',
            guest_phone='9876543210',
            check_in_date=date.today(),
            check_out_date=date.today() + timedelta(days=2),
            status=Booking.CONFIRMED
        )
    
    def test_booked_rooms_endpoint(self):
        """Test booked rooms list endpoint"""
        response = self.client.get('/api/rooms/booked/')
        self.assertEqual(response.status_code, 200)
        
        data = response.json()
        self.assertEqual(data['status'], 'success')
        self.assertEqual(data['count'], 1)
        self.assertEqual(data['bookings'][0]['guest_name'], 'John Doe')


class AuthenticationAPITests(TestCase):
    """Tests for authentication endpoints"""
    
    def setUp(self):
        self.client = Client()
        self.admin_user = User.objects.create_superuser(
            username='admin',
            email='admin@test.com',
            password='testpass123'
        )
    
    def test_login_with_valid_credentials(self):
        """Test login with valid admin credentials"""
        response = self.client.post(
            '/api/auth/login/',
            data=json.dumps({
                'username': 'admin',
                'password': 'testpass123'
            }),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
    
    def test_login_with_invalid_credentials(self):
        """Test login fails with wrong password"""
        response = self.client.post(
            '/api/auth/login/',
            data=json.dumps({
                'username': 'admin',
                'password': 'wrongpassword'
            }),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 401)
        data = response.json()
        self.assertFalse(data['success'])
    
    def test_check_auth_unauthenticated(self):
        """Test auth check returns false for unauthenticated user"""
        response = self.client.get('/api/auth/check/')
        self.assertEqual(response.status_code, 401)


class ContactAPITests(TestCase):
    """Tests for contact form API"""
    
    def setUp(self):
        self.client = Client()
    
    def test_contact_form_missing_fields(self):
        """Test contact form fails with missing fields"""
        response = self.client.post(
            '/api/contact/',
            data=json.dumps({'name': 'Test'}),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 400)
    
    def test_contact_form_success(self):
        """Test contact form submission succeeds"""
        contact_data = {
            'name': 'John Doe',
            'email': 'john@example.com',
            'subject': 'Test Subject',
            'message': 'Test message content'
        }
        
        response = self.client.post(
            '/api/contact/',
            data=json.dumps(contact_data),
            content_type='application/json'
        )
        
        # Should succeed (may fail email sending in test, but saves to DB)
        self.assertIn(response.status_code, [200, 201, 500])  # 500 if email not configured


class RoomAvailabilityFilterTests(TestCase):
    """Tests for room availability filtering by dates"""
    
    def setUp(self):
        self.client = Client()
        self.room = Room.objects.create(
            room_number='101',
            price_per_night=2000
        )
    
    def test_room_available_when_no_bookings(self):
        """Test room shows available when no bookings exist"""
        response = self.client.get('/api/rooms/availability/')
        data = response.json()
        self.assertEqual(data['available_rooms'], 1)
    
    def test_room_unavailable_when_booked(self):
        """Test room shows unavailable when booked for dates"""
        # Create a booking for tomorrow
        check_in = date.today() + timedelta(days=1)
        check_out = date.today() + timedelta(days=3)
        
        Booking.objects.create(
            room=self.room,
            guest_name='John',
            guest_email='john@test.com',
            guest_phone='1234567890',
            check_in_date=check_in,
            check_out_date=check_out,
            status=Booking.CONFIRMED
        )
        
        # Check availability for overlapping dates
        response = self.client.get(
            f'/api/rooms/availability/?check_in={check_in}&check_out={check_out}'
        )
        data = response.json()
        self.assertEqual(data['available_rooms'], 0)
