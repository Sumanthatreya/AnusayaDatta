import razorpay
import json
import hmac
import hashlib
import threading
from django.http import JsonResponse
from django.views import View
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.db import transaction
from django.utils import timezone
from datetime import datetime, timedelta
from .models import Booking, Room
from .emails import send_booking_emails


# Initialize Razorpay client
client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))

# Pending booking expiry time in minutes
PENDING_BOOKING_EXPIRY_MINUTES = 15


def cleanup_expired_pending_bookings():
    """Cancel pending bookings that haven't been paid within the expiry window"""
    expiry_time = timezone.now() - timedelta(minutes=PENDING_BOOKING_EXPIRY_MINUTES)
    
    expired = Booking.objects.filter(
        status=Booking.PENDING,
        payment_status=Booking.PAYMENT_PENDING,
        created_at__lt=expiry_time
    )
    
    count = expired.update(
        status=Booking.CANCELLED,
        payment_status=Booking.PAYMENT_FAILED
    )
    
    return count


@method_decorator(csrf_exempt, name='dispatch')
class CreateBookingOrderView(View):
    """Create a pending booking and Razorpay order"""
    
    def post(self, request):
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'success': False, 'message': 'Invalid JSON'}, status=400)
        
        # Get booking details
        guest_name = data.get('guest_name')
        guest_email = data.get('guest_email')
        guest_phone = data.get('guest_phone')
        check_in = data.get('check_in')
        check_out = data.get('check_out')
        room_type = data.get('room_type')  # Optional room type filter
        capacity = data.get('capacity')    # Optional capacity filter (for Executive Family)
        
        # Validate required fields
        if not all([guest_name, guest_email, guest_phone, check_in, check_out]):
            return JsonResponse({'success': False, 'message': 'All fields are required'}, status=400)
        
        # Parse dates
        try:
            check_in_date = datetime.strptime(check_in, '%Y-%m-%d').date()
            check_out_date = datetime.strptime(check_out, '%Y-%m-%d').date()
        except ValueError:
            return JsonResponse({'success': False, 'message': 'Invalid date format'}, status=400)
        
        # Validate dates
        if check_in_date >= check_out_date:
            return JsonResponse({'success': False, 'message': 'Check-out must be after check-in'}, status=400)
        
        # Clean up expired pending bookings before checking availability
        cleanup_expired_pending_bookings()
        
        # Use transaction with row-level locking to prevent race conditions
        try:
            with transaction.atomic():
                # Find available rooms with lock, filtered by room_type and capacity if provided
                available_rooms = Room.objects.select_for_update().filter(
                    is_available=True
                )
                
                # Apply room type filter if provided
                if room_type:
                    available_rooms = available_rooms.filter(room_type=room_type)
                
                # Apply capacity filter if provided (for Executive Family variants)
                if capacity:
                    available_rooms = available_rooms.filter(capacity=capacity)
                
                # Find a room that's not booked for the requested dates
                assigned_room = None
                
                for room in available_rooms:
                    # Check for overlapping bookings (confirmed/pending with successful payments, or pending payments in progress)
                    overlapping = Booking.objects.filter(
                        room=room,
                        status__in=[Booking.CONFIRMED, Booking.PENDING],
                        payment_status__in=[Booking.PAYMENT_SUCCESS, Booking.PAYMENT_PENDING],
                        check_in_date__lt=check_out_date,
                        check_out_date__gt=check_in_date
                    ).exists()
                    
                    if not overlapping:
                        assigned_room = room
                        break
                
                if not assigned_room:
                    return JsonResponse({
                        'success': False,
                        'message': 'No rooms available for selected dates. Please try different dates.'
                    }, status=400)
                
                # Calculate total price
                num_nights = (check_out_date - check_in_date).days
                total_amount = int(num_nights * assigned_room.price_per_night * 100)  # Amount in paise
                
                # Create Razorpay order
                try:
                    razorpay_order = client.order.create({
                        'amount': total_amount,
                        'currency': 'INR',
                        'payment_capture': 1,  # Auto capture
                        'notes': {
                            'guest_name': guest_name,
                            'guest_email': guest_email,
                        }
                    })
                except Exception as e:
                    return JsonResponse({
                        'success': False,
                        'message': f'Failed to create payment order: {str(e)}'
                    }, status=500)
                
                # Create pending booking (inside transaction to ensure atomicity)
                booking = Booking.objects.create(
                    room=assigned_room,
                    guest_name=guest_name,
                    guest_email=guest_email,
                    guest_phone=guest_phone,
                    check_in_date=check_in_date,
                    check_out_date=check_out_date,
                    total_amount=total_amount / 100,  # Store in rupees
                    status=Booking.PENDING,
                    payment_status=Booking.PAYMENT_PENDING,
                    razorpay_order_id=razorpay_order['id']
                )
        except Exception as e:
            return JsonResponse({
                'success': False,
                'message': f'Booking failed: {str(e)}'
            }, status=500)
        
        return JsonResponse({
            'success': True,
            'booking_id': booking.id,
            'order_id': razorpay_order['id'],
            'amount': total_amount,
            'currency': 'INR',
            'key_id': settings.RAZORPAY_KEY_ID,
            'booking_details': {
                'room_number': assigned_room.room_number,
                'nights': num_nights,
                'total_amount': float(booking.total_amount),
            },
            'prefill': {
                'name': guest_name,
                'email': guest_email,
                'contact': guest_phone,
            }
        })


@method_decorator(csrf_exempt, name='dispatch')
class VerifyPaymentView(View):
    """Verify Razorpay payment and confirm booking"""
    
    def post(self, request):
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'success': False, 'message': 'Invalid JSON'}, status=400)
        
        razorpay_order_id = data.get('razorpay_order_id')
        razorpay_payment_id = data.get('razorpay_payment_id')
        razorpay_signature = data.get('razorpay_signature')
        booking_id = data.get('booking_id')
        
        if not all([razorpay_order_id, razorpay_payment_id, razorpay_signature, booking_id]):
            return JsonResponse({'success': False, 'message': 'Missing payment details'}, status=400)
        
        # Get the booking
        try:
            booking = Booking.objects.get(id=booking_id, razorpay_order_id=razorpay_order_id)
        except Booking.DoesNotExist:
            return JsonResponse({'success': False, 'message': 'Booking not found'}, status=404)
        
        # Verify signature
        try:
            # Create signature verification string
            message = f"{razorpay_order_id}|{razorpay_payment_id}"
            generated_signature = hmac.new(
                settings.RAZORPAY_KEY_SECRET.encode(),
                message.encode(),
                hashlib.sha256
            ).hexdigest()
            
            if generated_signature != razorpay_signature:
                booking.payment_status = Booking.PAYMENT_FAILED
                booking.save()
                return JsonResponse({'success': False, 'message': 'Payment verification failed'}, status=400)
            
        except Exception as e:
            booking.payment_status = Booking.PAYMENT_FAILED
            booking.save()
            return JsonResponse({'success': False, 'message': f'Verification error: {str(e)}'}, status=500)
        
        # Payment verified successfully
        booking.razorpay_payment_id = razorpay_payment_id
        booking.razorpay_signature = razorpay_signature
        booking.payment_status = Booking.PAYMENT_SUCCESS
        booking.status = Booking.CONFIRMED
        booking.save()
        
        # Send confirmation emails in a background thread so SMTP latency
        # doesn't block the HTTP response (Gmail can take 30s+ per send).
        # NOTE: daemon=False so a `runserver` auto-reload (triggered by saving
        # any .py file) waits for the SMTP send to finish before restarting,
        # instead of killing the in-flight thread.
        threading.Thread(
            target=send_booking_emails,
            args=(booking, booking.room),
            daemon=False,
        ).start()
        
        return JsonResponse({
            'success': True,
            'message': 'Payment successful! Booking confirmed.',
            'booking': {
                'id': booking.id,
                'room_number': booking.room.room_number,
                'check_in': str(booking.check_in_date),
                'check_out': str(booking.check_out_date),
                'total_amount': float(booking.total_amount),
                'payment_id': razorpay_payment_id,
            },
            'email_sent': True,
        })


@method_decorator(csrf_exempt, name='dispatch')
class PaymentFailedView(View):
    """Handle payment failure"""
    
    def post(self, request):
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'success': False, 'message': 'Invalid JSON'}, status=400)
        
        booking_id = data.get('booking_id')
        razorpay_order_id = data.get('razorpay_order_id')
        error_message = data.get('error_message', 'Payment failed')
        
        if booking_id and razorpay_order_id:
            try:
                booking = Booking.objects.get(id=booking_id, razorpay_order_id=razorpay_order_id)
                booking.payment_status = Booking.PAYMENT_FAILED
                booking.status = Booking.CANCELLED
                booking.save()
            except Booking.DoesNotExist:
                pass
        
        return JsonResponse({
            'success': False,
            'message': error_message
        })
