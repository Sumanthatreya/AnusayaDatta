"""
Management command to clean up expired pending bookings.
Run this periodically via cron job or celery beat.

Usage:
    python manage.py cleanup_pending_bookings
    
Recommended cron schedule (every 5 minutes):
    */5 * * * * cd /path/to/project && python manage.py cleanup_pending_bookings
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from backend.models import Booking


class Command(BaseCommand):
    help = 'Clean up expired pending bookings (unpaid after 15 minutes)'

    def add_arguments(self, parser):
        parser.add_argument(
            '--minutes',
            type=int,
            default=15,
            help='Minutes after which pending bookings expire (default: 15)'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be deleted without actually deleting'
        )

    def handle(self, *args, **options):
        expiry_minutes = options['minutes']
        dry_run = options['dry_run']
        
        expiry_time = timezone.now() - timedelta(minutes=expiry_minutes)
        
        # Find expired pending bookings
        expired_bookings = Booking.objects.filter(
            status=Booking.PENDING,
            payment_status=Booking.PAYMENT_PENDING,
            created_at__lt=expiry_time
        )
        
        count = expired_bookings.count()
        
        if count == 0:
            self.stdout.write(self.style.SUCCESS('No expired pending bookings found.'))
            return
        
        if dry_run:
            self.stdout.write(self.style.WARNING(f'[DRY RUN] Would cancel {count} expired booking(s):'))
            for booking in expired_bookings:
                self.stdout.write(f'  - Booking #{booking.id}: {booking.guest_name}, Room {booking.room.room_number}, Created: {booking.created_at}')
        else:
            # Cancel expired bookings
            for booking in expired_bookings:
                booking.status = Booking.CANCELLED
                booking.payment_status = Booking.PAYMENT_FAILED
                booking.save()
                self.stdout.write(f'Cancelled expired booking #{booking.id} for {booking.guest_name}')
            
            self.stdout.write(self.style.SUCCESS(f'Successfully cancelled {count} expired booking(s).'))
