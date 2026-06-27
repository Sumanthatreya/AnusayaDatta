"""
Management command to mark past CONFIRMED bookings as COMPLETED.

A booking is considered past once its check_out_date is on or before today.
Run periodically (e.g. once a day) so the admin "Active Bookings" list and
status reports stay accurate.

Usage:
    python manage.py complete_past_bookings
    python manage.py complete_past_bookings --dry-run

Recommended cron schedule (daily, just after midnight):
    5 0 * * * cd /path/to/project && python manage.py complete_past_bookings
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from backend.models import Booking


class Command(BaseCommand):
    help = 'Mark CONFIRMED bookings whose check-out has passed as COMPLETED'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be updated without actually updating',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        today = timezone.now().date()

        past_bookings = Booking.objects.filter(
            status=Booking.CONFIRMED,
            check_out_date__lte=today,
        )

        count = past_bookings.count()

        if count == 0:
            self.stdout.write(self.style.SUCCESS('No past confirmed bookings to complete.'))
            return

        if dry_run:
            self.stdout.write(self.style.WARNING(f'[DRY RUN] Would mark {count} booking(s) as COMPLETED:'))
            for b in past_bookings.select_related('room'):
                self.stdout.write(
                    f'  - Booking #{b.id}: {b.guest_name}, Room {b.room.room_number}, '
                    f'check-out: {b.check_out_date}'
                )
            return

        updated = past_bookings.update(status=Booking.COMPLETED)
        self.stdout.write(self.style.SUCCESS(f'Marked {updated} booking(s) as COMPLETED.'))
