from django.core.mail import send_mail
from django.conf import settings
from django.template.loader import render_to_string
import logging

logger = logging.getLogger(__name__)


def send_booking_confirmation_to_guest(booking, room):
    """Send booking confirmation email to the guest"""
    subject = f'Booking Confirmed - Anusaya Datta (#{booking.id})'
    
    message = f"""
Dear {booking.guest_name},

Thank you for choosing Anusaya Datta! Your booking has been confirmed.

BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Booking ID: #{booking.id}
Room Number: {room.room_number}
Room Type: AC Room
Check-in Date: {booking.check_in_date}
Check-out Date: {booking.check_out_date}
Total Amount: ₹{booking.total_amount}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

GUEST INFORMATION:
Name: {booking.guest_name}
Email: {booking.guest_email}
Phone: {booking.guest_phone}

IMPORTANT INFORMATION:
• Check-in time: 2:00 PM
• Check-out time: 11:00 AM
• Please carry a valid ID proof at the time of check-in
• For any queries, contact us at: +91-XXXXXXXXXX

We look forward to welcoming you!

Best regards,
Anusaya Datta Team
    """
    
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[booking.guest_email],
            fail_silently=False,
        )
        logger.info(f"Booking confirmation email sent to guest: {booking.guest_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to guest: {str(e)}")
        return False


def send_booking_notification_to_staff(booking, room):
    """Send booking notification email to anusuyadatta staff"""
    subject = f'New Booking Alert - Room {room.room_number} (#{booking.id})'
    
    message = f"""
NEW BOOKING RECEIVED
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Booking ID: #{booking.id}
Created: {booking.created_at.strftime('%Y-%m-%d %H:%M')}

ROOM DETAILS:
• Room Number: {room.room_number}
• Room Type: AC Room
• Price/Night: ₹{room.price_per_night}

STAY DETAILS:
• Check-in: {booking.check_in_date}
• Check-out: {booking.check_out_date}
• Nights: {(booking.check_out_date - booking.check_in_date).days}
• Total Amount: ₹{booking.total_amount}

GUEST INFORMATION:
• Name: {booking.guest_name}
• Email: {booking.guest_email}
• Phone: {booking.guest_phone}

STATUS: {booking.status.upper()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
This is an automated notification from Anusaya Datta Booking System.
    """
    
    try:
        staff_email = getattr(settings, 'STAFF_NOTIFICATION_EMAIL', None)
        if not staff_email:
            logger.warning("STAFF_NOTIFICATION_EMAIL not configured")
            return False
            
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[staff_email],
            fail_silently=False,
        )
        logger.info(f"Booking notification email sent to staff: {staff_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to staff: {str(e)}")
        return False


def send_booking_emails(booking, room):
    """Send booking confirmation emails to both guest and staff"""
    guest_sent = send_booking_confirmation_to_guest(booking, room)
    staff_sent = send_booking_notification_to_staff(booking, room)
    
    return {
        'guest_email_sent': guest_sent,
        'staff_email_sent': staff_sent
    }
