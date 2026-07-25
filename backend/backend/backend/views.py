import json
from django.shortcuts import render, get_object_or_404, redirect
from django.http import JsonResponse
from django.views import View
from django.utils import timezone
from django.contrib import messages
from datetime import datetime
from .models import Room, Booking
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.contrib.auth import authenticate, login, logout
from .emails import send_booking_emails


# ==================== Health Check ====================

class HealthCheckView(View):
    """Simple health check endpoint for container orchestration"""
    
    def get(self, request):
        return JsonResponse({'status': 'healthy', 'service': 'anusuyadatta-backend'})


# ==================== Authentication Views ====================

@method_decorator(csrf_exempt, name='dispatch')
class LoginView(View):
    """API endpoint for staff login"""
    
    def post(self, request):
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'success': False, 'message': 'Invalid JSON'}, status=400)
        
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return JsonResponse({'success': False, 'message': 'Username and password required'}, status=400)
        
        user = authenticate(request, username=username, password=password)
        
        if user is not None:
            if user.is_superuser or user.is_staff:
                login(request, user)
                return JsonResponse({
                    'success': True,
                    'message': 'Login successful',
                    'user': {
                        'username': user.username,
                        'is_staff': user.is_staff,
                        'is_superuser': user.is_superuser,
                    }
                })
            else:
                return JsonResponse({'success': False, 'message': 'Access denied. Staff only.'}, status=403)
        else:
            return JsonResponse({'success': False, 'message': 'Invalid credentials'}, status=401)


@method_decorator(csrf_exempt, name='dispatch')
class LogoutView(View):
    """API endpoint for staff logout"""
    
    def post(self, request):
        logout(request)
        return JsonResponse({'success': True, 'message': 'Logged out successfully'})


class CheckAuthView(View):
    """Check if user is authenticated and is staff/superuser"""
    
    def get(self, request):
        if request.user.is_authenticated and (request.user.is_superuser or request.user.is_staff):
            return JsonResponse({
                'authenticated': True,
                'user': {
                    'username': request.user.username,
                    'is_staff': request.user.is_staff,
                    'is_superuser': request.user.is_superuser,
                }
            })
        return JsonResponse({'authenticated': False}, status=401)


# ==================== Template Views ====================

def dashboard_view(request):
    """Dashboard page with overview statistics"""
    today = timezone.now().date()
    
    booked_today = Booking.objects.filter(
        status__in=[Booking.CONFIRMED, Booking.PENDING],
        check_in_date__lte=today,
        check_out_date__gt=today
    ).count()
    
    context = {
        'total_rooms': Room.objects.count(),
        'available_rooms': Room.objects.filter(is_available=True).count(),
        'booked_today': booked_today,
        'active_bookings': Booking.objects.filter(status__in=[Booking.CONFIRMED, Booking.PENDING]).count(),
        'recent_bookings': Booking.objects.select_related('room').order_by('-created_at')[:5],
    }
    return render(request, 'dashboard.html', context)


def available_rooms_page(request):
    """Page to view and filter available rooms"""
    room_type = request.GET.get('room_type')
    capacity = request.GET.get('capacity')
    check_in = request.GET.get('check_in')
    check_out = request.GET.get('check_out')
    
    rooms = Room.objects.filter(is_available=True)
    
    if room_type:
        rooms = rooms.filter(room_type=room_type)
    if capacity:
        rooms = rooms.filter(capacity=capacity)
    
    if check_in and check_out:
        check_in_date = datetime.strptime(check_in, '%Y-%m-%d').date()
        check_out_date = datetime.strptime(check_out, '%Y-%m-%d').date()
        booked_room_ids = Booking.objects.filter(
            status__in=[Booking.CONFIRMED, Booking.PENDING],
            check_in_date__lt=check_out_date,
            check_out_date__gt=check_in_date
        ).values_list('room_id', flat=True)
        rooms = rooms.exclude(id__in=booked_room_ids)
    
    context = {
        'rooms': rooms,
    }
    return render(request, 'available_rooms.html', context)


def booked_rooms_page(request):
    """Page to view and filter booked rooms"""
    status = request.GET.get('status')
    date = request.GET.get('date')
    
    bookings = Booking.objects.filter(
        status__in=[Booking.CONFIRMED, Booking.PENDING]
    ).select_related('room')
    
    if status:
        bookings = bookings.filter(status=status)
    if date:
        filter_date = datetime.strptime(date, '%Y-%m-%d').date()
        bookings = bookings.filter(
            check_in_date__lte=filter_date,
            check_out_date__gt=filter_date
        )
    
    context = {
        'bookings': bookings,
    }
    return render(request, 'booked_rooms.html', context)


def rooms_summary_page(request):
    """Page to view room summary and breakdown"""
    today = timezone.now().date()
    
    booked_today = Booking.objects.filter(
        status__in=[Booking.CONFIRMED, Booking.PENDING],
        check_in_date__lte=today,
        check_out_date__gt=today
    ).count()
    
    room_breakdown = {}
    for room_type, display_name in Room.ROOM_TYPE_CHOICES:
        type_rooms = Room.objects.filter(room_type=room_type)
        room_breakdown[display_name] = {
            'total': type_rooms.count(),
            'available': type_rooms.filter(is_available=True).count(),
            'capacities': list(
                type_rooms.values_list('capacity', flat=True).distinct().order_by('capacity')
            ),
        }
    
    context = {
        'rooms': Room.objects.all(),
        'total_rooms': Room.objects.count(),
        'available_rooms': Room.objects.filter(is_available=True).count(),
        'booked_today': booked_today,
        'room_breakdown': room_breakdown,
    }
    return render(request, 'rooms_summary.html', context)


def book_room_page(request, room_id):
    """Page to book a specific room"""
    room = get_object_or_404(Room, id=room_id)
    
    # Get dates from query params (if coming from available rooms page)
    check_in = request.GET.get('check_in', '')
    check_out = request.GET.get('check_out', '')
    
    if request.method == 'POST':
        guest_name = request.POST.get('guest_name')
        guest_email = request.POST.get('guest_email')
        guest_phone = request.POST.get('guest_phone')
        check_in = request.POST.get('check_in')
        check_out = request.POST.get('check_out')
        
        if not all([guest_name, guest_email, guest_phone, check_in, check_out]):
            messages.error(request, 'All fields are required.')
        else:
            check_in_date = datetime.strptime(check_in, '%Y-%m-%d').date()
            check_out_date = datetime.strptime(check_out, '%Y-%m-%d').date()
            
            # Check if room is available for these dates
            overlapping = Booking.objects.filter(
                room=room,
                status__in=[Booking.CONFIRMED, Booking.PENDING],
                check_in_date__lt=check_out_date,
                check_out_date__gt=check_in_date
            ).exists()
            
            if overlapping:
                messages.error(request, 'Room is not available for the selected dates.')
            elif check_out_date <= check_in_date:
                messages.error(request, 'Check-out date must be after check-in date.')
            else:
                # Create the booking
                booking = Booking.objects.create(
                    room=room,
                    guest_name=guest_name,
                    guest_email=guest_email,
                    guest_phone=guest_phone,
                    check_in_date=check_in_date,
                    check_out_date=check_out_date,
                    status=Booking.CONFIRMED
                )
                messages.success(request, f'Booking confirmed! Booking ID: {booking.id}. Total: ₹{booking.total_amount}')
                return redirect('booked-rooms-page')
    
    context = {
        'room': room,
        'check_in': check_in,
        'check_out': check_out,
    }
    return render(request, 'book_room.html', context)


# ==================== API Views ====================

class RoomAvailabilitySummaryView(View):
    """Get availability summary grouped by room type and bed count"""
    def get(self, request):
        check_in = request.GET.get('check_in')
        check_out = request.GET.get('check_out')

        if check_in and check_out:
            check_in_date = datetime.strptime(check_in, '%Y-%m-%d').date()
            check_out_date = datetime.strptime(check_out, '%Y-%m-%d').date()
        else:
            check_in_date = timezone.now().date()
            check_out_date = check_in_date

        booked_room_ids = Booking.objects.filter(
            status__in=[Booking.CONFIRMED, Booking.PENDING],
            check_in_date__lt=check_out_date,
            check_out_date__gt=check_in_date
        ).values_list('room_id', flat=True)

        # Build breakdown by room type
        # For Executive Family, group by capacity to show different variants
        room_types = []
        for rtype, rtype_label in Room.ROOM_TYPE_CHOICES:
            qs = Room.objects.filter(room_type=rtype, is_available=True)
            if not qs.exists():
                continue
            
            if rtype == Room.EXECUTIVE_FAMILY:
                # Group Executive Family rooms by capacity
                capacities = qs.values_list('capacity', flat=True).distinct()
                for cap in sorted(capacities):
                    cap_qs = qs.filter(capacity=cap)
                    available = cap_qs.exclude(id__in=booked_room_ids).count()
                    sample = cap_qs.first()
                    room_types.append({
                        'room_type': rtype,
                        'room_type_label': f'{rtype_label} ({cap} Guests)',
                        'capacity': cap,
                        'total': cap_qs.count(),
                        'available': available,
                        'price_per_night': float(sample.price_per_night) if sample else 0,
                    })
            else:
                available = qs.exclude(id__in=booked_room_ids).count()
                sample = qs.first()
                room_types.append({
                    'room_type': rtype,
                    'room_type_label': rtype_label,
                    'capacity': sample.capacity if sample else 0,
                    'total': qs.count(),
                    'available': available,
                    'price_per_night': float(sample.price_per_night) if sample else 0,
                })

        total_rooms = Room.objects.filter(is_available=True).count()
        available_count = Room.objects.filter(is_available=True).exclude(id__in=booked_room_ids).count()

        return JsonResponse({
            'success': True,
            'total_rooms': total_rooms,
            'available_rooms': available_count,
            'room_types': room_types,
            'check_in': check_in,
            'check_out': check_out
        })

# Auto-assign and book a room
@method_decorator(csrf_exempt, name='dispatch')
class AutoAssignBookingView(View):
    def post(self, request):
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'success': False, 'message': 'Invalid JSON'}, status=400)
        
        # Get booking details (simplified - no room type/bed count needed)
        guest_name = data.get('guest_name')
        guest_email = data.get('guest_email')
        guest_phone = data.get('guest_phone')
        check_in = data.get('check_in')
        check_out = data.get('check_out')
        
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
        
        # Get optional room type and capacity filter
        room_type = data.get('room_type')
        capacity = data.get('capacity')  # For Executive Family variants

        available_rooms = Room.objects.filter(is_available=True)
        if room_type:
            available_rooms = available_rooms.filter(room_type=room_type)
        if capacity:
            available_rooms = available_rooms.filter(capacity=capacity)

        # Find a room not booked for the requested dates
        assigned_room = None
        for room in available_rooms:
            overlapping = Booking.objects.filter(
                room=room,
                status__in=[Booking.CONFIRMED, Booking.PENDING],
                check_in_date__lt=check_out_date,
                check_out_date__gt=check_in_date
            ).exists()
            if not overlapping:
                assigned_room = room
                break
        
        if not assigned_room:
            return JsonResponse({
                'success': False,
                'message': 'No rooms available for the selected dates. Please try different dates.'
            }, status=400)
        
        # Calculate total price
        num_nights = (check_out_date - check_in_date).days
        total_price = num_nights * assigned_room.price_per_night
        
        # Create booking with auto-assigned room
        booking = Booking.objects.create(
            room=assigned_room,
            guest_name=guest_name,
            guest_email=guest_email,
            guest_phone=guest_phone,
            check_in_date=check_in_date,
            check_out_date=check_out_date,
            total_amount=total_price,
            status='confirmed'
        )
        
        # Send confirmation emails to guest and staff
        email_status = send_booking_emails(booking, assigned_room)
        
        return JsonResponse({
            'success': True,
            'message': 'Booking confirmed successfully!',
            'booking': {
                'id': booking.id,
                'room_number': assigned_room.room_number,
                'check_in': str(booking.check_in_date),
                'check_out': str(booking.check_out_date),
                'nights': num_nights,
                'total_price': float(booking.total_amount),
            },
            'email_sent': email_status.get('guest_email_sent', False)
        })

class AvailableRoomsView(View):
    """View to get count of available AC rooms"""
    
    def get(self, request):
        check_in = request.GET.get('check_in')
        check_out = request.GET.get('check_out')
        
        # Start with rooms marked as available
        rooms = Room.objects.filter(is_available=True)
        
        # If check-in and check-out dates provided, exclude rooms with overlapping bookings
        if check_in and check_out:
            check_in_date = datetime.strptime(check_in, '%Y-%m-%d').date()
            check_out_date = datetime.strptime(check_out, '%Y-%m-%d').date()
            
            # Get rooms that have overlapping confirmed/pending bookings
            booked_room_ids = Booking.objects.filter(
                status__in=[Booking.CONFIRMED, Booking.PENDING],
                check_in_date__lt=check_out_date,
                check_out_date__gt=check_in_date
            ).values_list('room_id', flat=True)
            
            rooms = rooms.exclude(id__in=booked_room_ids)
        
        # Get price (all rooms same price)
        first_room = Room.objects.first()
        price = str(first_room.price_per_night) if first_room else '2000'
        
        return JsonResponse({
            'status': 'success',
            'available_count': rooms.count(),
            'total_rooms': 16,
            'price_per_night': price,
        })


class BookedRoomsView(View):
    """View to get all booked rooms with booking details"""
    
    def get(self, request):
        # Get query parameters for filtering
        status = request.GET.get('status')
        date = request.GET.get('date')  # Filter bookings active on this date
        
        # Get active bookings (confirmed or pending)
        bookings = Booking.objects.filter(
            status__in=[Booking.CONFIRMED, Booking.PENDING]
        )
        
        # Apply filters
        if status:
            bookings = bookings.filter(status=status)
        if date:
            filter_date = datetime.strptime(date, '%Y-%m-%d').date()
            bookings = bookings.filter(
                check_in_date__lte=filter_date,
                check_out_date__gt=filter_date
            )
        
        # Build response
        booking_list = []
        for booking in bookings.select_related('room'):
            booking_list.append({
                'booking_id': booking.id,
                'room_id': booking.room.id,
                'room_number': booking.room.room_number,
                'room_type': booking.room.room_type,
                'room_type_label': booking.room.get_room_type_display(),
                'capacity': booking.room.capacity,
                'guest_name': booking.guest_name,
                'guest_email': booking.guest_email,
                'guest_phone': booking.guest_phone,
                'check_in_date': str(booking.check_in_date),
                'check_out_date': str(booking.check_out_date),
                'status': booking.get_status_display(),
                'total_amount': str(booking.total_amount) if booking.total_amount else None,
            })
        
        return JsonResponse({
            'status': 'success',
            'count': len(booking_list),
            'bookings': booking_list
        })


class RoomAvailabilityCheckView(View):
    """Check if a specific room is available for given dates"""
    
    def get(self, request, room_id):
        room = get_object_or_404(Room, id=room_id)
        
        check_in = request.GET.get('check_in')
        check_out = request.GET.get('check_out')
        
        if not check_in or not check_out:
            return JsonResponse({
                'status': 'error',
                'message': 'check_in and check_out dates are required (format: YYYY-MM-DD)'
            }, status=400)
        
        check_in_date = datetime.strptime(check_in, '%Y-%m-%d').date()
        check_out_date = datetime.strptime(check_out, '%Y-%m-%d').date()
        
        # Check for overlapping bookings
        overlapping_bookings = Booking.objects.filter(
            room=room,
            status__in=[Booking.CONFIRMED, Booking.PENDING],
            check_in_date__lt=check_out_date,
            check_out_date__gt=check_in_date
        ).exists()
        
        is_available = room.is_available and not overlapping_bookings
        
        return JsonResponse({
            'status': 'success',
            'room_id': room.id,
            'room_number': room.room_number,
            'is_available': is_available,
            'check_in': check_in,
            'check_out': check_out,
        })


class RoomsSummaryView(View):
    """Get a summary of available and booked rooms"""
    
    def get(self, request):
        total_rooms = Room.objects.count()
        
        # Get currently booked rooms (bookings active today)
        today = timezone.now().date()
        booked_room_ids = Booking.objects.filter(
            status__in=[Booking.CONFIRMED, Booking.PENDING],
            check_in_date__lte=today,
            check_out_date__gt=today
        ).values_list('room_id', flat=True)
        
        currently_booked = len(set(booked_room_ids))
        
        # Available = rooms marked available AND not currently booked
        available_rooms = Room.objects.filter(is_available=True).exclude(
            id__in=booked_room_ids
        ).count()
        
        return JsonResponse({
            'status': 'success',
            'summary': {
                'total_rooms': total_rooms,
                'available_rooms': available_rooms,
                'booked_rooms': currently_booked,
            }
        })


class AdminDashboardView(View):
    """Admin dashboard data - requires staff authentication"""
    
    def get(self, request):
        # Check if user is authenticated and is staff
        if not request.user.is_authenticated or not (request.user.is_superuser or request.user.is_staff):
            return JsonResponse({'success': False, 'message': 'Unauthorized'}, status=401)
        
        today = timezone.now().date()
        
        # Get all rooms with their current booking status
        rooms_data = []
        for room in Room.objects.all().order_by('room_number'):
            # Check if room has active booking today
            current_booking = Booking.objects.filter(
                room=room,
                status__in=[Booking.CONFIRMED, Booking.PENDING],
                check_in_date__lte=today,
                check_out_date__gt=today
            ).first()
            
            # Get upcoming bookings for this room
            upcoming_bookings = Booking.objects.filter(
                room=room,
                status__in=[Booking.CONFIRMED, Booking.PENDING],
                check_in_date__gt=today
            ).order_by('check_in_date')[:3]
            
            rooms_data.append({
                'id': room.id,
                'room_number': room.room_number,
                'room_type': room.room_type,
                'room_type_label': room.get_room_type_display(),
                'capacity': room.capacity,
                'price_per_night': float(room.price_per_night),
                'is_available': room.is_available,
                'status': 'occupied' if current_booking else 'available',
                'current_guest': current_booking.guest_name if current_booking else None,
                'current_booking': {
                    'id': current_booking.id,
                    'guest_name': current_booking.guest_name,
                    'guest_email': current_booking.guest_email,
                    'guest_phone': current_booking.guest_phone,
                    'check_in': str(current_booking.check_in_date),
                    'check_out': str(current_booking.check_out_date),
                    'total_amount': float(current_booking.total_amount) if current_booking.total_amount else 0,
                } if current_booking else None,
                'upcoming_bookings': [{
                    'id': b.id,
                    'guest_name': b.guest_name,
                    'check_in': str(b.check_in_date),
                    'check_out': str(b.check_out_date),
                } for b in upcoming_bookings]
            })
        
        # Get all active bookings (still upcoming or in-progress today).
        # Past bookings (check-out already passed) are excluded so the admin
        # list reflects what's actually live; the `complete_past_bookings`
        # management command will flip them to COMPLETED.
        active_bookings = Booking.objects.filter(
            status__in=[Booking.CONFIRMED, Booking.PENDING],
            check_out_date__gt=today,
        ).select_related('room').order_by('check_in_date')
        
        bookings_data = [{
            'id': b.id,
            'room_number': b.room.room_number,
            'guest_name': b.guest_name,
            'guest_email': b.guest_email,
            'guest_phone': b.guest_phone,
            'check_in': str(b.check_in_date),
            'check_out': str(b.check_out_date),
            'status': b.status,
            'total_amount': float(b.total_amount) if b.total_amount else 0,
            'created_at': b.created_at.strftime('%Y-%m-%d %H:%M'),
        } for b in active_bookings]
        
        # Summary stats
        total_rooms = Room.objects.count()
        booked_room_ids = Booking.objects.filter(
            status__in=[Booking.CONFIRMED, Booking.PENDING],
            check_in_date__lte=today,
            check_out_date__gt=today
        ).values_list('room_id', flat=True)
        
        return JsonResponse({
            'success': True,
            'summary': {
                'total_rooms': total_rooms,
                'occupied_today': len(set(booked_room_ids)),
                'available_today': total_rooms - len(set(booked_room_ids)),
                'total_active_bookings': len(bookings_data),
            },
            'rooms': rooms_data,
            'bookings': bookings_data,
        })


# ==================== Contact Message View ====================
@method_decorator(csrf_exempt, name='dispatch')
class ContactMessageView(View):
    """API endpoint to receive contact form messages"""
    
    def post(self, request):
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'success': False, 'message': 'Invalid JSON'}, status=400)
        
        name = data.get('name', '').strip()
        email = data.get('email', '').strip()
        subject = data.get('subject', '').strip()
        message = data.get('message', '').strip()
        
        # Validate required fields
        if not all([name, email, subject, message]):
            return JsonResponse({
                'success': False, 
                'message': 'All fields are required'
            }, status=400)
        
        # Import here to avoid circular imports
        from .models import ContactMessage
        from django.core.mail import send_mail
        from django.conf import settings
        
        # Save to database
        contact_msg = ContactMessage.objects.create(
            name=name,
            email=email,
            subject=subject,
            message=message
        )
        
        # Send email notification to anusuyadatta staff
        try:
            email_subject = f"New Contact Message: {subject}"
            email_body = f"""
New contact message received from the website:

From: {name}
Email: {email}
Subject: {subject}

Message:
{message}

---
This message was sent via the Anusaya Datta website contact form.
"""
            send_mail(
                email_subject,
                email_body,
                settings.EMAIL_HOST_USER,
                [settings.EMAIL_HOST_USER],  # Send to anusuyadatta email
                fail_silently=True,
            )
        except Exception as e:
            print(f"Failed to send contact notification email: {e}")
        
        return JsonResponse({
            'success': True,
            'message': 'Your message has been sent successfully. We will get back to you soon!'
        })


# ==================== Price Update View ====================
@method_decorator(csrf_exempt, name='dispatch')
class UpdateRoomPriceView(View):
    """API endpoint to update room price (staff only)"""
    
    def post(self, request):
        # Check if user is authenticated and is staff
        if not request.user.is_authenticated or not (request.user.is_superuser or request.user.is_staff):
            return JsonResponse({'success': False, 'message': 'Unauthorized'}, status=401)
        
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'success': False, 'message': 'Invalid JSON'}, status=400)
        
        new_price = data.get('price')
        room_id = data.get('room_id')        # Optional - update a single room
        room_type = data.get('room_type')    # Optional - update all rooms of a type
        capacity = data.get('capacity')      # Optional - narrow room_type by capacity (e.g. Executive Family 5-guest)

        if new_price is None:
            return JsonResponse({'success': False, 'message': 'Price is required'}, status=400)

        try:
            new_price = float(new_price)
            if new_price <= 0:
                raise ValueError("Price must be positive")
        except (ValueError, TypeError):
            return JsonResponse({'success': False, 'message': 'Invalid price value'}, status=400)

        if room_id:
            # Update a single room's price
            try:
                room = Room.objects.get(id=room_id)
                room.price_per_night = new_price
                room.save()
                return JsonResponse({
                    'success': True,
                    'message': f'Price updated to ₹{new_price} for Room {room.room_number}',
                    'new_price': new_price,
                    'room_number': room.room_number,
                })
            except Room.DoesNotExist:
                return JsonResponse({'success': False, 'message': 'Room not found'}, status=404)
        elif room_type:
            # Update all rooms of a given category (optionally narrowed by capacity)
            valid_types = {choice[0] for choice in Room.ROOM_TYPE_CHOICES}
            if room_type not in valid_types:
                return JsonResponse({'success': False, 'message': 'Invalid room_type'}, status=400)

            qs = Room.objects.filter(room_type=room_type)
            scope_label = dict(Room.ROOM_TYPE_CHOICES)[room_type]

            if capacity is not None:
                try:
                    capacity_int = int(capacity)
                    if capacity_int <= 0:
                        raise ValueError
                except (ValueError, TypeError):
                    return JsonResponse({'success': False, 'message': 'Invalid capacity'}, status=400)
                qs = qs.filter(capacity=capacity_int)
                scope_label = f'{scope_label} ({capacity_int} guests)'

            updated_count = qs.update(price_per_night=new_price)
            if updated_count == 0:
                return JsonResponse({
                    'success': False,
                    'message': f'No rooms matched for {scope_label}',
                }, status=404)

            return JsonResponse({
                'success': True,
                'message': f'Price updated to ₹{new_price} for {updated_count} {scope_label} room(s)',
                'new_price': new_price,
                'updated_rooms': updated_count,
                'room_type': room_type,
                'capacity': capacity,
            })
        else:
            # Update all rooms
            updated_count = Room.objects.all().update(price_per_night=new_price)
            return JsonResponse({
                'success': True,
                'message': f'Price updated to ₹{new_price} for all {updated_count} rooms',
                'new_price': new_price,
                'updated_rooms': updated_count
            })


# ==================== Complete Past Bookings View ====================
@method_decorator(csrf_exempt, name='dispatch')
class CompletePastBookingsView(View):
    """Mark CONFIRMED bookings whose check-out has passed as COMPLETED.

    Same logic as the `complete_past_bookings` management command, exposed so
    the admin UI can trigger it on demand.
    """

    def post(self, request):
        if not request.user.is_authenticated or not (request.user.is_superuser or request.user.is_staff):
            return JsonResponse({'success': False, 'message': 'Unauthorized'}, status=401)

        today = timezone.now().date()
        past_bookings = Booking.objects.filter(
            status=Booking.CONFIRMED,
            check_out_date__lte=today,
        )
        updated = past_bookings.update(status=Booking.COMPLETED)

        return JsonResponse({
            'success': True,
            'message': (
                f'Marked {updated} past booking(s) as completed.'
                if updated else 'No past bookings to complete.'
            ),
            'updated': updated,
        })
