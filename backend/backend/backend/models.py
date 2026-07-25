from django.db import models


class Room(models.Model):
    """Anusuyadatta rooms - 12 rooms total"""

    SUITE = 'suite'
    CLASSIC = 'classic'
    EXECUTIVE = 'executive'
    EXECUTIVE_FAMILY = 'executive_family'

    ROOM_TYPE_CHOICES = [
        (SUITE, 'Suite Room'),
        (CLASSIC, 'Classic Room'),
        (EXECUTIVE, 'Executive Room'),
        (EXECUTIVE_FAMILY, 'Executive Family Room'),
    ]

    room_number = models.CharField(max_length=10, unique=True)
    room_type = models.CharField(max_length=30, choices=ROOM_TYPE_CHOICES, default=CLASSIC)
    capacity = models.PositiveIntegerField(default=2, help_text='Maximum number of persons')
    price_per_night = models.DecimalField(max_digits=10, decimal_places=2, default=2500)
    is_available = models.BooleanField(default=True)
    description = models.TextField(blank=True, default='AC Room with attached bathroom')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Room {self.room_number} ({self.get_room_type_display()} - {self.capacity} persons)"


class Booking(models.Model):
    PENDING = 'pending'
    CONFIRMED = 'confirmed'
    CANCELLED = 'cancelled'
    COMPLETED = 'completed'

    STATUS_CHOICES = [
        (PENDING, 'Pending'),
        (CONFIRMED, 'Confirmed'),
        (CANCELLED, 'Cancelled'),
        (COMPLETED, 'Completed'),
    ]
    
    # Payment status choices
    PAYMENT_PENDING = 'pending'
    PAYMENT_SUCCESS = 'success'
    PAYMENT_FAILED = 'failed'
    
    PAYMENT_STATUS_CHOICES = [
        (PAYMENT_PENDING, 'Pending'),
        (PAYMENT_SUCCESS, 'Success'),
        (PAYMENT_FAILED, 'Failed'),
    ]

    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='bookings')
    guest_name = models.CharField(max_length=200)
    guest_email = models.EmailField()
    guest_phone = models.CharField(max_length=20)
    check_in_date = models.DateField()
    check_out_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=PENDING)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    
    # Payment fields
    razorpay_order_id = models.CharField(max_length=100, blank=True, null=True)
    razorpay_payment_id = models.CharField(max_length=100, blank=True, null=True)
    razorpay_signature = models.CharField(max_length=200, blank=True, null=True)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default=PAYMENT_PENDING)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Booking: {self.guest_name} - Room {self.room.room_number} ({self.check_in_date} to {self.check_out_date})"

    def save(self, *args, **kwargs):
        # Calculate total amount based on nights stayed
        if self.check_in_date and self.check_out_date:
            nights = (self.check_out_date - self.check_in_date).days
            self.total_amount = self.room.price_per_night * nights
        super().save(*args, **kwargs)


class ContactMessage(models.Model):
    """Store contact form messages from users"""
    name = models.CharField(max_length=200)
    email = models.EmailField()
    subject = models.CharField(max_length=300)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Message from {self.name}: {self.subject[:50]}"

    class Meta:
        ordering = ['-created_at']
